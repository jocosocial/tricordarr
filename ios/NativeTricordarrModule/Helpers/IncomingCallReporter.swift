//
//  IncomingCallReporter.swift
//  Tricordarr
//

import Foundation
import RNCallKeep
import TricordarrKit
import os

/// Reports incoming KrakenTalk calls to CallKit from native code, so a call rings when the app is
/// suspended or was launched in the background for it and JavaScript has not run yet (#669).
/// JavaScript takes the call over from RNCallKeep's `didDisplayIncomingCall` event, whose
/// `payload` is the `userInfo` reported here. See `CallKitService.ts`.
enum IncomingCallReporter {
	/// How long a call rings before it is ended as unanswered. The floor for a call whose end this
	/// device never hears about, which would otherwise ring until the user dismissed it.
	private static let ringTimeout: TimeInterval = 60

	/// Reasons understood by `+[RNCallKeep endCallWithUUID:reason:]`. Mirrors `CallEndReason` in
	/// `CallKitService.ts`.
	private enum EndReason: Int32 {
		case remoteEnded = 2
		case unanswered = 3
		case answeredElsewhere = 4
	}

	private static let logger = Logger(subsystem: Bundle.main.bundleIdentifier ?? "Tricordarr", category: "IncomingCallReporter")

	/// Sets up CallKit and starts listening for calls. Call from `didFinishLaunching`, before React
	/// Native starts.
	static func install() {
		// The simulator keeps the JavaScript path (an in-app screen instead of CallKit).
		#if targetEnvironment(simulator)
			let isSimulator = true
		#else
			let isSimulator = false
		#endif
		guard !isSimulator else { return }

		// Must match CALLKEEP_OPTIONS.ios in CallKitService.ts. Once set up here, RNCallKeep ignores
		// the setup() call JavaScript makes.
		RNCallKeep.setup([
			"appName": "Tricordarr",
			"supportsVideo": false,
			"maximumCallsPerCallGroup": "1",
			"maximumCallGroups": "1",
			"includesCallsInRecents": true,
		])

		Notifications.shared.incomingCallHandler = { userInfo in report(userInfo) }
		Notifications.shared.callStoppedHandler = { callID, reason in stopRinging(callID: callID, reason: reason) }
		CallSignalRelay.observe { callID, reason in stopRinging(callID: callID, reason: reason) }
		Notifications.appLaunched()
	}

	/// Shows the incoming call through CallKit. CallKit refuses a call ID it already has, so a call
	/// JavaScript reported first from its own socket is not shown twice.
	private static func report(_ userInfo: [AnyHashable: Any]) {
		guard let callID = userInfo["callID"] as? String, UUID(uuidString: callID) != nil,
			let callerID = userInfo["callerID"] as? String
		else {
			logger.error("Incoming call without a usable callID or callerID")
			return
		}
		var payload: [String: Any] = [:]
		for (key, value) in userInfo {
			if let key = key as? String {
				payload[key] = value
			}
		}
		let name = (userInfo["displayName"] as? String) ?? (userInfo["username"] as? String) ?? "KrakenTalk"
		logger.log("Reporting incoming call \(callID, privacy: .public)")
		RNCallKeep.reportNewIncomingCall(
			callID,
			handle: callerID,
			handleType: "generic",
			hasVideo: false,
			localizedCallerName: name,
			supportsHolding: false,
			supportsDTMF: false,
			supportsGrouping: false,
			supportsUngrouping: false,
			fromPushKit: false,
			payload: payload,
			withCompletionHandler: nil
		)
		DispatchQueue.main.asyncAfter(deadline: .now() + ringTimeout) {
			end(callID: callID, reason: .unanswered)
		}
	}

	/// The call was answered on another device, or ended before anyone picked up.
	private static func stopRinging(callID: String, reason: CallStopReason) {
		end(callID: callID, reason: reason == .answeredElsewhere ? .answeredElsewhere : .remoteEnded)
	}

	/// Ends the call in CallKit unless it has been answered here. A connected call belongs to
	/// JavaScript, which ends it when its phone socket closes. This also keeps the
	/// `phoneCallAnswered` the server sends to the answering device from ending its own call.
	private static func end(callID: String, reason: EndReason) {
		guard UUID(uuidString: callID) != nil, !RNCallKeep.isCallActive(callID) else { return }
		logger.log("Ending ringing call \(callID, privacy: .public) reason \(reason.rawValue, privacy: .public)")
		RNCallKeep.endCall(withUUID: callID, reason: reason.rawValue)
	}
}
