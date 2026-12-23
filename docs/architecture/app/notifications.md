# Notifications

The ship has no internet, so Google's and Apple's push services can't reach a phone. Tricordarr keeps its own connection to
the server open in the background, and native code turns what arrives into notifications. This works with the app closed.

Phone calls build on this and have [their own page](calls.md). To add a notification type, see
[Generated Code](../../conventions/data/generated-code.md#notification-types).

## What must stay true

- **Native code posts notifications, not JavaScript.** The app's own socket only updates what is on screen.
- **There is one background service per device, with a connection for each account.** Switching accounts doesn't restart
  it.
- **Each account uses its own settings, mute time and token.** The active account is always connected. Others are if "Notify
  When Not Active" is on.
- **A notification always knows its account.** IDs are only unique within an account. Tapping one for another account
  switches to that account first.
- **JavaScript sends native the full list of accounts**, and native works out what changed. Call `startPushProvider()` after
  anything that affects the list.
- **A type that native doesn't know a setting for is on.** Only turning it off turns it off. This covers types added by an
  update before the app has been opened.

## When the connection fails

| | Android | iOS |
|---|---|---|
| Can't reach the server | Stops after 10 failures in a row, and says so | Keeps trying |
| Token rejected | Stops, and marks the account | Keeps trying until the app stops syncing the account |
| After the cruise | Doesn't start by itself after a restart, unless "Keep running after the cruise" is on | Runs on the ship's Wi-Fi only |

Android gives up because a day in port would otherwise drain the battery. Opening the app starts it again. Rejoining Wi-Fi
doesn't.

## Android

Notifications come from a foreground service in the `push` package. It has no access to React.

- **Never change a channel's ID or group.** People lose their settings for it. Android also freezes a channel's importance
  and vibration when it is first created, so changing those only affects new installs. That is why ringing has a channel of
  its own.
- **The service type is `remoteMessaging`**, which is already declared to Google Play. Any other type needs a new
  declaration.
- **Chats are "conversation" notifications**, with the sender's photo. The service's own notifications have an explicit group.
  Without one, Android bundles everything together and the chats lose their place.
- **Loading a photo holds up that account's connection**, which keeps messages in order. Keep its time limit well under the
  30-second ping.
- **Never use `ic_notification` as a sender's picture.** It is a plain white shape for the status bar.
- **Swiping away the service's notification doesn't stop the service.**

## iOS

Notifications come from a Local Push extension, which iOS runs only on the Wi-Fi networks we list. The app does the same job
itself when the extension isn't running.

- **The network list combines every account's server.** On any one network, the other accounts fail and retry. That is
  expected.
- **The extension can't see the app's files.** Anything both need, such as sender photos, goes in the App Group.
- **Showing the sender's photo needs the Communication Notifications capability** on the app and the extension. Without it a
  plain notification appears and the reason is logged.
- **There is no Mark as Read button.**

The letters shown when someone has no photo are defined once per platform. Change `NotificationAvatar.swift` and
`NotificationPlanner.kt` together.

## Testing

The parts that matter most can't be automated. Use the
[notification scenarios](../../runbooks/testing/manual-checks.md#notification-scenarios) on real devices.
