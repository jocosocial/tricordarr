package com.tricordarr

import android.content.Intent
import android.content.pm.ActivityInfo
import android.content.res.Configuration
import android.hardware.display.DisplayManager
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.util.DisplayMetrics
import android.view.Display
import android.view.ViewTreeObserver
import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate
import expo.modules.ReactActivityDelegateWrapper

class MainActivity : ReactActivity() {

  /**
   * Returns the name of the main component registered from JavaScript. This is used to schedule
   * rendering of the component.
   *
   * This has to case-match with what we put as the "name" value in `app.json`.
   */
  override fun getMainComponentName(): String = "Tricordarr"

  /**
   * Returns the instance of the [ReactActivityDelegate]. We use [DefaultReactActivityDelegate]
   * which allows you to enable New Architecture with a single boolean flags [fabricEnabled]
   */
  override fun createReactActivityDelegate(): ReactActivityDelegate =
      ReactActivityDelegateWrapper(this, BuildConfig.IS_NEW_ARCHITECTURE_ENABLED, DefaultReactActivityDelegate(this, mainComponentName, fabricEnabled))

  /**
   * Keeps the activity's intent current. A notification tap while the process is dead but the task
   * is still in recents delivers its deep link here, and React Native only soft-fails when the React
   * context is null, so without this the tap's URL would be dropped on the next cold start.
   */
  override fun onNewIntent(intent: Intent) {
    setIntent(intent)
    super.onNewIntent(intent)
  }

  /**
   * The smallest side of the physical display in dp, measured the way React Native measures `Dimensions.get('screen')`
   * (DisplayMetricsHolder: `defaultDisplay.getRealMetrics`), so this and `isTabletDevice` in
   * src/Libraries/Layout/TabletDevice.ts always agree. `configuration.smallestScreenWidthDp` is not used: it follows the
   * app window, which shrinks in split screen and excludes the system bars, so a tablet near the line could be locked
   * to portrait while JS still lays it out as a tablet.
   */
  @Suppress("DEPRECATION")
  private fun smallestDisplaySideDp(): Float {
    val metrics = DisplayMetrics()
    windowManager.defaultDisplay.getRealMetrics(metrics)
    return minOf(metrics.widthPixels, metrics.heightPixels) / metrics.density
  }

  /**
   * Phones are locked to portrait; tablets rotate freely. The manifest cannot split by device, so it is set here.
   * 600dp is the smallest display side of a tablet, the same line as ANDROID_TABLET_MIN_SMALLEST_SIDE in
   * src/Libraries/Layout/TabletDevice.ts (keep them equal). The display does not change on rotation or in split
   * screen, only when a foldable folds or unfolds, so a foldable counts as a tablet while unfolded.
   */
  private fun applyOrientationPolicy() {
    val target =
        if (smallestDisplaySideDp() >= 600f) {
          ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED
        } else {
          ActivityInfo.SCREEN_ORIENTATION_PORTRAIT
        }
    // Only write on a change: setting requestedOrientation can itself trigger a configuration change.
    if (requestedOrientation != target) {
      requestedOrientation = target
    }
  }

  /**
   * Re-applies the orientation policy when the physical display changes (a foldable folding or unfolding, a resized
   * display). A configuration change can arrive before the display reports its new size, so this is the reliable
   * signal; onConfigurationChanged also re-applies, for the cases where the display is already current.
   */
  private val displayListener =
      object : DisplayManager.DisplayListener {
        override fun onDisplayAdded(displayId: Int) {}

        override fun onDisplayRemoved(displayId: Int) {}

        override fun onDisplayChanged(displayId: Int) {
          if (displayId == Display.DEFAULT_DISPLAY) {
            applyOrientationPolicy()
          }
        }
      }

  private val splashHandler = Handler(Looper.getMainLooper())
  private var isSplashHeld = false

  /**
   * Keeps the system's launch splash up until JavaScript has something to show. The system removes it when the app
   * draws its first frame, so drawing is held back until then. The time limit is for a startup that hangs: the user
   * then sees whatever the app has drawn.
   *
   * Not in debug builds, where the dev launcher is the first thing to appear and never releases it.
   */
  private fun holdSplash() {
    if (BuildConfig.DEBUG) {
      return
    }
    isSplashHeld = true
    val decorView = window.decorView
    decorView.viewTreeObserver.addOnPreDrawListener(
        object : ViewTreeObserver.OnPreDrawListener {
          override fun onPreDraw(): Boolean {
            if (isSplashHeld) {
              return false
            }
            decorView.viewTreeObserver.removeOnPreDrawListener(this)
            return true
          }
        })
    splashHandler.postDelayed({ releaseSplash() }, SPLASH_TIME_LIMIT_MS)
  }

  /** Lets the app draw, which removes the launch splash. Call on the UI thread. Safe to call more than once. */
  fun releaseSplash() {
    if (!isSplashHeld) {
      return
    }
    isSplashHeld = false
    splashHandler.removeCallbacksAndMessages(null)
    window.decorView.invalidate()
  }

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    holdSplash()
    applyOrientationPolicy()
    getSystemService(DisplayManager::class.java)
        .registerDisplayListener(displayListener, Handler(Looper.getMainLooper()))
  }

  override fun onDestroy() {
    splashHandler.removeCallbacksAndMessages(null)
    getSystemService(DisplayManager::class.java).unregisterDisplayListener(displayListener)
    super.onDestroy()
  }

  /** The manifest's configChanges makes a fold or unfold arrive here instead of restarting the activity. */
  override fun onConfigurationChanged(newConfig: Configuration) {
    super.onConfigurationChanged(newConfig)
    applyOrientationPolicy()
  }

  private companion object {
    /** Keep equal to `timeLimit` in ios/Tricordarr/SceneDelegate.swift. */
    const val SPLASH_TIME_LIMIT_MS = 10_000L
  }
}
