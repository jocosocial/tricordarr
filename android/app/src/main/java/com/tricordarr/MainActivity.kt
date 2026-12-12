package com.tricordarr

import android.content.Intent
import android.content.pm.ActivityInfo
import android.content.res.Configuration
import android.os.Bundle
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
   * Phones are locked to portrait; tablets rotate freely. The manifest cannot split by device, so it is set here.
   * 600dp is the smallest screen side of a tablet, the same line as ANDROID_TABLET_MIN_SMALLEST_SIDE in
   * src/Libraries/Layout/TabletDevice.ts (keep them equal). smallestScreenWidthDp does not change on rotation, only
   * when a foldable folds or unfolds, so a foldable counts as a tablet while unfolded.
   */
  private fun applyOrientationPolicy() {
    val target =
        if (resources.configuration.smallestScreenWidthDp >= 600) {
          ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED
        } else {
          ActivityInfo.SCREEN_ORIENTATION_PORTRAIT
        }
    // Only write on a change: setting requestedOrientation can itself trigger a configuration change.
    if (requestedOrientation != target) {
      requestedOrientation = target
    }
  }

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    applyOrientationPolicy()
  }

  /** The manifest's configChanges makes a fold or unfold arrive here instead of restarting the activity. */
  override fun onConfigurationChanged(newConfig: Configuration) {
    super.onConfigurationChanged(newConfig)
    applyOrientationPolicy()
  }
}
