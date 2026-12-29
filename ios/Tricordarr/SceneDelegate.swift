internal import Expo
import UIKit

/// Scene delegate required by the iOS 27 SDK. Expo's base class creates the window from the
/// connecting scene, starts React Native, and forwards URL, user-activity and lifecycle events
/// to `AppDelegate` and the Expo app delegate subscribers.
@objc(SceneDelegate)
class SceneDelegate: ExpoAppSceneDelegate {
	/// Keep equal to `SPLASH_TIME_LIMIT_MS` in MainActivity.kt.
	private static let timeLimit: TimeInterval = 10

	private var splashView: UIView?
	private var splashTimer: Timer?

	override func scene(
		_ scene: UIScene,
		willConnectTo session: UISceneSession,
		options connectionOptions: UIScene.ConnectionOptions
	) {
		super.scene(scene, willConnectTo: session, options: connectionOptions)
		// In debug builds the dev launcher is the first thing to appear and never hides the splash.
		#if !DEBUG
			holdSplash()
		#endif
	}

	override func sceneDidDisconnect(_ scene: UIScene) {
		hideSplash()
		super.sceneDidDisconnect(scene)
	}

	/// Keeps the launch screen up until JavaScript has something to show. iOS removes its own when the
	/// window appears, so this covers the window with an identical one. The time limit is for a startup
	/// that hangs: the user then sees whatever the app has drawn.
	private func holdSplash() {
		guard let window,
		      let splash = UIStoryboard(name: "LaunchScreen", bundle: nil).instantiateInitialViewController()?.view
		else { return }
		splash.frame = window.bounds
		splash.autoresizingMask = [.flexibleWidth, .flexibleHeight]
		window.addSubview(splash)
		splashView = splash

		NotificationCenter.default.addObserver(
			self, selector: #selector(hideSplash), name: Notification.Name("hideSplashRequested"), object: nil
		)
		splashTimer = Timer.scheduledTimer(
			timeInterval: Self.timeLimit, target: self, selector: #selector(hideSplash), userInfo: nil, repeats: false
		)
	}

	@objc private func hideSplash() {
		splashTimer?.invalidate()
		splashTimer = nil
		splashView?.removeFromSuperview()
		splashView = nil
	}
}
