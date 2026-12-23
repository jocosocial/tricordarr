# Calls

KrakenTalk calls have to ring when the app is closed, keep going in the background, and stop ringing when someone answers on
another device.

## What must stay true

- **Ringing never waits for JavaScript.** It may not be running.
- **Declining and hanging up work without JavaScript.** Answering doesn't, because the call's audio needs the app's own
  connection.
- **Signals that end a call can't be turned off** or muted. They keep phones in step and aren't there to inform anyone.
- **The same call may be reported twice**, by the background connection and by the app. The second report is ignored.
- **Only the active account can take a call.** On iOS, a call for another account ends with an explanation.

## Android

- **Ringing is an ordinary high-priority notification, not a `CallStyle` one.** Android only allows `CallStyle` with a
  full-screen permission, which Google Play limits to calling and alarm apps.
- **A foreground service runs during a call.** Its `microphone` type is what keeps the microphone on in the background. It
  has its own Google Play declaration. The `phoneCall` type isn't an option, because it needs Android's Telecom framework.
- **The microphone is owned by native code**, so hanging up from the notification can release it.

## iOS

- **CallKit shows the call.** The push extension wakes the app, and native code tells CallKit before JavaScript starts.
- **The delegate for this is set as the app launches.** Setting it later misses the call that launched the app.
- **CallKit is set up in two places**, `IncomingCallReporter.swift` and `CallKitService.ts`. Their options must match.
- **The extension can't end a call**, so it passes that on to the app. Ringing also stops after 60 seconds.
- **The simulator only shows the in-app screen.** Test ringing on an iPhone, on a Wi-Fi network from the list.

One case is untested. If iOS launches a closed app for a call without opening a window, React Native may not start. The call
would ring and could be answered, but have no sound until the app is opened.
