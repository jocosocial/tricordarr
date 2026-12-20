//
//  CallSignalRelay.swift
//  Tricordarr
//

import Foundation

/// Why a call that was ringing on this device should stop.
public enum CallStopReason: String {
	/// The callee picked up on another device.
	case answeredElsewhere
	/// The caller hung up, or the call was declined.
	case ended
}

/// Carries "this call stopped ringing" from the push extension to the app.
///
/// `NEAppPushProvider` can only report an incoming call; it has no way to end one. The extension
/// still hears `phoneCallAnswered` and `phoneCallEnded` on its socket while the app is in the
/// background, so it writes the signal to the shared App Group and posts a Darwin notification,
/// which the app (kept running by the ringing CallKit call) picks up.
public enum CallSignalRelay {
	private static let darwinName = "com.grantcohoe.tricordarr.callsignal" as CFString
	private static let callIDKey = "call_signal_call_id"
	private static let reasonKey = "call_signal_reason"

	private static var handler: ((String, CallStopReason) -> Void)?

	/// Extension side: tell the app that `callID` stopped ringing.
	static func post(callID: String, reason: CallStopReason) {
		guard let defaults = UserDefaults(suiteName: WebsocketNotifier.appGroupSuiteName) else { return }
		defaults.set(callID, forKey: callIDKey)
		defaults.set(reason.rawValue, forKey: reasonKey)
		CFNotificationCenterPostNotification(
			CFNotificationCenterGetDarwinNotifyCenter(),
			CFNotificationName(darwinName),
			nil,
			nil,
			true
		)
	}

	/// App side: call `handler` on the main queue for every signal the extension posts. Call once.
	public static func observe(_ handler: @escaping (String, CallStopReason) -> Void) {
		self.handler = handler
		// A Darwin notification callback is a C function pointer, so it cannot capture anything.
		// It reads the signal back from the App Group instead.
		CFNotificationCenterAddObserver(
			CFNotificationCenterGetDarwinNotifyCenter(),
			nil,
			{ _, _, _, _, _ in CallSignalRelay.deliver() },
			darwinName,
			nil,
			.deliverImmediately
		)
	}

	/// Reads the last posted signal from the App Group and hands it to the observer.
	private static func deliver() {
		guard let defaults = UserDefaults(suiteName: WebsocketNotifier.appGroupSuiteName),
			let callID = defaults.string(forKey: callIDKey),
			let reason = defaults.string(forKey: reasonKey).flatMap(CallStopReason.init(rawValue:))
		else { return }
		DispatchQueue.main.async {
			handler?(callID, reason)
		}
	}
}
