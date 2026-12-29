internal import Expo
import React
import ReactAppDependencyProvider
import TricordarrKit
import UIKit

@main
class AppDelegate: ExpoAppDelegate, ExpoReactNativeFactoryProvider {
	// The scene delegate (ExpoAppSceneDelegate) creates the window and starts React Native into it.
	// iOS 27 traps at launch for apps that have not adopted the UIScene lifecycle.
	var reactNativeFactoryModuleName: String { "Tricordarr" }

	var window: UIWindow?

	var reactNativeDelegate: ReactNativeDelegate?
	var reactNativeFactory: RCTReactNativeFactory?

	override func application(
		_ application: UIApplication,
		didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil
	) -> Bool {
		// Clear Keychain on first launch after reinstall
		Keychain.clearIfNecessary()

		let delegate = ReactNativeDelegate()
		let factory = ExpoReactNativeFactory(delegate: delegate)
		delegate.dependencyProvider = RCTAppDependencyProvider()

		reactNativeDelegate = delegate
		reactNativeFactory = factory

		// Lets @mattermost/react-native-paste-input locate TextInput views by tag. Without it,
		// pasting an image into a composer delivers no paste event.
		PasteInputModule.setup(factory.rootViewFactory)

		// Setup foreground notification handler. This has to be done pretty early in the app
		// startup process otherwise we could miss notification events.
		// https://developer.apple.com/documentation/usernotifications/unusernotificationcenterdelegate
		UNUserNotificationCenter.current().delegate = Notifications.shared
		Notifications.appForegrounded()

		// We do not trigger the push notification system to start here. We need configuration that
		// comes from the JavaScript side.

		// Incoming calls are the exception. iOS can launch the app in the background to deliver a
		// call the push extension reported, so CallKit and the push manager's delegate have to be
		// ready before JavaScript runs.
		IncomingCallReporter.install()

		return super.application(application, didFinishLaunchingWithOptions: launchOptions)
	}

	// Deep links, universal links and app lifecycle events arrive on ExpoAppSceneDelegate, which
	// forwards them to the ExpoAppDelegate subscribers and RCTLinkingManager.

	// Cmd+Return from a hardware keyboard. React Native's text input doesn't report modifier keys, so it is
	// caught here, at the end of the responder chain that every screen and modal shares.
	override var keyCommands: [UIKeyCommand]? {
		let submit = UIKeyCommand(input: "\r", modifierFlags: .command, action: #selector(keyboardSubmit))
		submit.discoverabilityTitle = "Submit or Save"
		// Otherwise a text view takes the key as a new line.
		submit.wantsPriorityOverSystemBehavior = true
		return (super.keyCommands ?? []) + [submit]
	}

	@objc private func keyboardSubmit() {
		NotificationCenter.default.post(name: Notification.Name("keyboardSubmitRequested"), object: nil)
	}
}

class ReactNativeDelegate: ExpoReactNativeFactoryDelegate {
	override func sourceURL(for bridge: RCTBridge) -> URL? {
		// needed to return the correct URL for expo-dev-client.
		bridge.bundleURL ?? bundleURL()
	}

	override func bundleURL() -> URL? {
		#if DEBUG
			RCTBundleURLProvider.sharedSettings().jsBundleURL(forBundleRoot: ".expo/.virtual-metro-entry")
		#else
			Bundle.main.url(forResource: "main", withExtension: "jsbundle")
		#endif
	}
}
