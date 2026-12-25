//
//  SocketStatusRelay.swift
//  Tricordarr
//

import Foundation

/// Tells the app that a notification socket's persisted status changed.
///
/// The socket runs in the push extension or in the app, and both write its status to the shared App
/// Group. A Darwin notification reaches the app from either one. It carries no data: the app reads
/// the status again when it hears it.
public class SocketStatusRelay: NSObject {
	private static let darwinName = "com.grantcohoe.tricordarr.socketstatus" as CFString

	/// Either process: the persisted status of some account's socket changed.
	static func post() {
		CFNotificationCenterPostNotification(
			CFNotificationCenterGetDarwinNotifyCenter(),
			CFNotificationName(darwinName),
			nil,
			nil,
			true
		)
	}

	/// Registers with the Darwin center the first time it is read, so it happens once per process.
	private static let registration: Void = {
		// A Darwin notification callback is a C function pointer, so it cannot capture anything.
		CFNotificationCenterAddObserver(
			CFNotificationCenterGetDarwinNotifyCenter(),
			nil,
			{ _, _, _, _, _ in
				NotificationCenter.default.post(name: Foundation.Notification.Name("socketStatusDidChange"), object: nil)
			},
			darwinName,
			nil,
			.deliverImmediately
		)
	}()

	/// App side: post `socketStatusDidChange` in this process for every change from now on. The name
	/// is matched by `RCTNativeTricordarrModule`. Safe to call again.
	@objc public static func startObserving() {
		_ = registration
	}
}
