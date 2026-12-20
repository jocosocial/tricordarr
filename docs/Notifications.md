# Notifications

Push notifications on a ship with no FCM/APNs: a socket to the Swiftarr server stays open in the
background and turns events into local notifications.

## JS contract

`specs/NativeTricordarrModule.ts`: `syncPushAccounts`, `setPushAccountEnabled`,
`startBackgroundService`, `stopBackgroundService`, `getWebsocketStatus` (array, one entry per
account), `cancelContentNotification`, `cancelSecondaryNotifications`, and the events
`onNotificationSocketEvent`, `onBackgroundStatusChanged`, `onMarkAsRead` (Android only).

- `accountID` is the `Account.accountID` from the account model (see
  [Accounts and Sessions](Accounts%20and%20Sessions.md)). Native treats it as an opaque string.
- The JS in-app notification socket (`SocketProvider`) still runs while the app is foregrounded, for
  the active account's cache invalidation. The native service posts the notifications.

## Accounts

Both platforms: one background provider per device, one socket per account inside it. The provider
is device-wide, not part of a session: it is not torn down when the session changes.

- **Which accounts** (`selectPushAccounts` in `Push/PushAccounts.ts`): the active account, plus any
  other signed-in account whose `backgroundNotifications` preference is on (Settings > Background
  Connection > "Notify When Not Active", on by default; turning it off saves the battery and
  server load of one more socket). Never an account that is signed out, revoked, or on a server in pre-registration
  mode, and none at all before setup is complete or with the background worker switched off.
  Each account is filtered with its own push preferences and mute time.
- **Syncing**: `startPushProvider()` (`Push/index.ts`) is a reconcile, the same on both platforms.
  It reads the account model from storage, hands native the full list through `syncPushAccounts`,
  and starts the provider, or stops it when the list is empty. `PushNotificationService` calls it
  on launch, on every session change (it remounts with the session), and when the account list, a
  token, a push preference or the Wi-Fi networks change. Native reopens only the sockets whose
  server or token changed. `stopPushProvider()` stops every account. `SessionProvider` does not
  touch the provider on a switch.
- **Identity**: content IDs are only unique within an account, so each notification is scoped to
  its account (Android tag `acct:<accountID>`; iOS identifier `<accountID>:<contentID>` and thread
  `accountID`) and shows the username (Android sub text, iOS subtitle) when more than one account
  is connected. On Android "Connection lost" is one notification per account and the service
  notification lists the connected usernames.
- **Taps**: the deep link carries `?account=<accountID>`. `NavigationProvider`'s linking filter
  drops a link for an account that is not the active one, and `AccountLinkHandler` switches to that
  account (`useAccountSwitcher`, so a signed-out account gets the login form) and opens the link
  once the new session has mounted. The marker is stripped before routing, so it never becomes a
  route param. Helpers are in `Libraries/Notifications/AccountLink.ts`.
- **Mark as Read** (Android) runs natively with the token of the notification's account.
  `onMarkAsRead` carries the `accountID` and JS syncs caches only if that account is active.
- **Dismissing**: `cancelContentNotification` / `cancelSecondaryNotifications` in `Content.ts` go
  through native on both platforms, for the active account.
- **Status**: `getWebsocketStatus()` has one entry per connected account. The header indicator
  (`useBackgroundConnectionStatus`) shows the active account's; the settings screen lists them all.
- **Log**: entries carry the `accountID` of the socket that delivered them. The log screen labels
  another account's events and does not open them.
- **Revoked** (Android): a rejected token marks that account's socket `Revoked` natively and stops retrying.
  JS marks the account revoked when it next uses that token; an inactive account stays `signedIn`
  in the account model until then.

## Shared event table

`specs/NotificationEvents.json` is the one hand-edited source for event type to channel, title, tap
URL, and mark-as-read path, plus the channel and group definitions. All three platforms get
generated source from it: `scripts/generate-notification-events.js` writes
`src/Structs/NotificationEvents.generated.ts` (the TS `NotificationTypeData` enum, merged with a
namespace holding the channel names, a `specs` table with every type's title, doc, channel and tap
URL, and the `getTitle()` / `getUrl()` helpers the notification log uses; import it from
`SocketStructs.ts`, which re-exports it),
`ios/TricordarrKit/Generated/NotificationEvents.generated.swift` (which includes the Swift
`NotificationTypeData` enum, with each case's doc comment taken from the JSON `doc` field) and
`android/app/src/main/java/com/tricordarr/push/NotificationEventTable.generated.kt`. All are checked
in, marked `@generated`, and must not be edited by hand. Run `npm run codegen:notifications` after
changing the JSON; CI runs it with `--check` and fails on stale output.

Every `NotificationTypeData` value must appear in either `events` or `unposted` (types that never
post a notification: `phoneCallAnswered`, `alertwordTwarrt`, `twarrtMention`,
`microKaraokeSongReady`). Each entry carries a `doc` string, which becomes the doc comment on the
TS and Swift enum cases; an optional `note` becomes `//` lines above it. `unposted` maps type to
`{title, doc}`, plus `deprecated: true` for a type that is no longer used (the Twarrt types) and
`signal: true` for call signalling (below). Both
enums, the TS spec table and the Swift `eventSpec` switch are generated from the JSON, so they cannot
disagree.

The TS side builds the push notification settings from `specs` too. `contentNotificationCategories`
(`Content.ts`) uses each type's `title` and `doc` as the setting label and help text, and disables a
deprecated type's toggle. `contentNotificationSections` groups the settings by channel (sections
sorted by channel name) for `PushNotificationSettingsScreen`, with unposted types in a final "Other"
section and signal and deprecated types left out (so the Twarrt types have no setting). The default
`AppConfig.pushNotifications` turns every type on except deprecated ones. Natively, only an explicit
`false` in an account's synced preferences turns a type off: a type the preferences do not list yet
(added by an app update, before JS has synced again) is on, on both platforms.

`signal: true` marks call signalling (`phoneCallAnswered`, `phoneCallEnded`). A signal type has no
setting, and neither platform checks the category toggles for it: they exist to keep the call UI in
step, not to inform the user. Mute does not stop a signal ending a ring either, on either platform.
On Android, `phoneCallEnded` still posts "Call Ended" over the ringing notification (same call ID),
and `phoneCallAnswered` dismisses the ringing notification (`PlanResult.Dismiss`). While the account
is muted, `phoneCallEnded` dismisses the ringing notification too, in place of posting. On iOS
neither signal posts anything. In the foreground CallKit is driven by `CallProvider` from the app's
own socket: `phoneCallAnswered` ends a call that is still ringing on this device with the
`AnsweredElsewhere` reason, while the device that answered is already past ringing and is left alone.

How a call rings when the app is not in the foreground is under "Incoming calls" in the iOS section.

`__tests__/unit/TestNotificationEvents.ts` checks the JSON against the declared channels,
`RouteDefinitions`, and the generated files; `TestNotificationSettings.ts` checks the settings
sections; `NotificationPlannerTest` checks the Kotlin side.

Do not change channel IDs or group membership: group binding is immutable and a new ID loses user
customizations. The normal content channels (`seamail`, `lfg`, `announcements`, `forums`, `events`) use a custom
vibration pattern, short-short-long (`[0, 120, 80, 120, 80, 400]` ms), so they do not feel like the
system default double buzz. Android freezes a channel's vibration once it exists, so the pattern only
applies to fresh installs; there is no migration for existing channels.

Importance is frozen the same way. A channel is `IMPORTANCE_DEFAULT` unless the JSON sets
`"importance": "high"`, which only `krakentalkringing` does: a ringing call has to pop up over other apps.
That is why the ringing call has its own channel instead of `krakentalkcalls`, which was created at default
importance on every existing install and now only carries the silent in-call notification.

Add a new event by adding it to the JSON (`events` or `unposted`), then run
`npm run codegen:notifications`. No platform needs a hand edit for the enum, the setting or its
default. Behaviour beyond posting is still hand-written: the cache invalidation per type in
`NotificationDataListener`, and the call handling in `NotificationPlanner`, `WebsocketNotifier` and
`CallProvider`.

## Android: native foreground service

`android/app/src/main/java/com/tricordarr/push/`. It runs with no React context, so notifications keep arriving
after the app is swiped away or the device reboots.

| Piece                                         | Role                                                                                                                                                                                                                                       |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `TwitarrPushService`                          | Foreground service (`remoteMessaging`). One `AccountConnection` per enabled account. Reconciles with the store every 30s, reconnects on `onAvailable`.                                                                                     |
| `AccountConnection`                           | OkHttp 4.9.2 WebSocket to `<server><urlPrefix>/notification/socket`, 30s ping (detects half-open sockets), 1s to 30s jittered backoff. A 401 on the handshake means the token was revoked: status becomes `Revoked` and it stops retrying. |
| `PushAccountStore`                            | Accounts and tokens, encrypted with an app-owned AndroidKeyStore AES-GCM key. JS replaces the list with `syncPushAccounts`; native never reads expo-secure-store.                                                                          |
| `NotificationPlanner` / `NotificationBuilder` | Port of the old `generatePushNotificationFromEvent` / `generateContentNotification`. The planner is Android-free and unit tested.                                                                                                          |
| `MarkAsReadReceiver`                          | The "Mark as Read" action: cancels the notification, calls the endpoint with the account's token, emits `onMarkAsRead` so JS refreshes caches.                                                                                             |
| `CallActionReceiver`                          | Decline (ringing) and Hang Up (in call) on the KrakenTalk notifications: clears the call locally, then posts `/phone/decline/{callID}` with the account's token. Works with no JS running.                                                 |
| `PushBootReceiver`                            | Restarts the service on `BOOT_COMPLETED` and `MY_PACKAGE_REPLACED` (not `LOCKED_BOOT_COMPLETED`: Keystore needs first unlock).                                                                                                             |
| `PushStatusStore`                             | Per-account health (`state`, last healthcheck, `failedCount`, `startedAt`). Native is the source of truth; JS pulls `getWebsocketStatus()`.                                                                                                |

Event types with `messaging: true` in the shared table (Seamail, LFG and private event messages) post
as `MessagingStyle`, appending each new message to the notification already showing for that chat;
the rest use `BigTextStyle`.

The sender `Person` is the event's `author` (a `UserHeader` Swiftarr sends on chat, mention and
alert-word events), named by display name or username.

A chat notification with an author is a _conversation_ notification (Android 11+), like Signal's or
Google Messages': `publishConversationShortcut` pushes a long-lived dynamic shortcut per chat
(`chat:<accountID>:<contentID>`) and the notification links it with `setShortcutId` and `setLocusId`.
Android then shows it in the Conversations section, with the sender's avatar as the only icon (the
app icon is a small badge on it), and a header of "sender • Tricordarr • time". The conversation
layout leaves out the subtext, so the event title ("New Seamail") and the account username are
not shown there. Recent chats also appear on the launcher icon's long-press menu, as with other
messaging apps; Android caps the number of dynamic shortcuts and drops the oldest.

The service, call and connection notifications share an explicit group (`STATUS_GROUP`). Android
bundles an app's ungrouped notifications together on its own, and that bundle would pull chats out
of the Conversations section with the service notification.

The avatar comes from `NotificationAvatar`:

- **Photo**: the author's `userImage`, loaded through Glide from
  `<server><urlPrefix>/image/thumb/<userImage>`. That is the URL `AvatarImage` shows, and the service
  shares the process, and so the Glide singleton, with FastImage, whose disk cache is keyed on the bare
  URL. A photo the app has shown costs no request, and one fetched here is cached for the app. The load
  is cache-only first, then one network try capped at 4s. It blocks the account's socket reader
  thread, which keeps events in order; keep it well under the 30s ping. The app's `glide` dependency
  must match FastImage's `glideVersion`.
- **Letters**, when there is no photo or it fails: white on brand blue, from
  `NotificationPlanner.avatarInitials`. That is the first letter of the username, except the shared
  accounts `moderator` (M), `twitarrteam` (TT), `communitysupport` (CS) and `tho` (THO). The same map is
  in `NotificationAvatar.swift` on iOS; change both together.
- **No author** (a server that predates the field): the round launcher icon
  (`R.mipmap.ic_launcher_round`), since without an icon Android draws a letter avatar from the title
  ("N" for "New Seamail"). Do not use `ic_notification` there: it is the white status-bar silhouette.

The service posts three notifications of its own:

- **Service**: the foreground notification, listing the connected usernames. It is not `ongoing`,
  so on Android 14+ the user can swipe it away. The service keeps running, and the notification
  stays gone until the service next enters the foreground.
- **Twitarr Connection Lost**: one per account, posted when the account stops retrying after 10
  consecutive failures (see "Giving up" below).
- **Tap to reconnect**: posted when Android refuses to let the service enter the foreground, which
  happens on API 31+ when it is started from the background. Opening the app starts it again.

### Foreground service type

`remoteMessaging`, the type the app already declares to Play, so no new declaration is needed. It
has no time cap and is not on the Android 15 boot-restart blocklist. `specialUse` (subtype
"persistent local-network notification socket; no FCM available at sea") is the more literal fit
but needs a fresh Play declaration.

`CallService` (the in-call notification) declares `microphone|remoteMessaging`. `microphone` is what keeps
`AudioRecord` capturing when the app is backgrounded (Android 11+ silences it otherwise). It needs
`FOREGROUND_SERVICE_MICROPHONE`, `RECORD_AUDIO` granted when the service starts, and its own Play Console
foreground-service declaration. `phoneCall` is not an option: it requires the Telecom framework.

### Testing

- `cd android && ./gradlew :app:testDebugUnitTest` for the Kotlin unit tests.
- Device matrix (not automatable): foreground, background, swiped away, reboot, Doze, battery
  optimization on/off, airplane mode toggle, server `auth/logout` (expect `Revoked`), tap with the
  process dead but the task in recents, Mark as Read from the shade.

### Before raising `targetSdk` to 37

Android 17 adds the `ACCESS_LOCAL_NETWORK` runtime permission for apps that target it. It is deliberately
not declared today because `targetSdk` is 36, so raising the target is a blocker until it is handled:

- The Twitarr server lives on the ship's network, so every request and the notification socket are
  local-network traffic whenever the server resolves to a private address.
- Without the grant, the worker's connections would fail the same way an unreachable server does, and
  the failures would count toward giving up. A boot-started service has no UI to ask from.
- Declare the permission, request it from the app while it is visible (ahead of starting the worker),
  and treat a denial as its own state in Background Connection settings rather than as a connection
  failure.
- Confirm the exact behavior (which hosts count as local, and whether a hostname that resolves to a
  private address is covered) against the Android 17 docs when doing the bump; this note was written
  before that was tested.

### Giving up

Android only. iOS has no failure count and never gives up: a failed socket is retried on the
healthcheck timer for as long as the account is synced.

A port call takes the user out of reach of the ship's server, so the worker does not retry forever. An
account that fails 10 times in a row with no successful connection between them
(`HealthTracker.DEFAULT_GIVE_UP_AFTER_FAILURES`) stops retrying and its state becomes `Stopped`. With the
reconnect backoff (1s doubling to 30s) that is about 2.5 to 3 minutes, but the limit is the count, not
the time. Its "connection lost" notification says to open the app. When every account has given up or is
revoked, the service stops itself. Opening the app (`startBackgroundService`) restarts accounts that gave up.
Rejoining Wi-Fi does not, because the network callback only wakes connections that are still retrying.

### After the cruise

Android only. iOS ignores `autoStartUntil` (`PushAccountConfig` does not carry it) and has no
`keepRunningAfterCruise` toggle: the extension runs whenever the device is on one of the
manager's `matchSSIDs`.

A boot or app-update restart nobody asked for must not run forever. JS puts `autoStartUntil` on each
synced account (`selectPushAccounts`): the end of its server's cruise (start day plus length, in the
port timezone, from the mirrored `ServerProfile`), or nothing if the dates are not known yet or the
device-wide `keepRunningAfterCruise` setting is on (Background Connection settings). `PushBootReceiver` calls
`PushServiceController.startOnBoot`, which skips the start when no enabled account may auto-start. Opening
the app still starts the worker (`startBackgroundService`), and a worker that is already running is not
stopped.

## Android: call foreground service

`CallService` keeps the process alive, with an ongoing notification, while a KrakenTalk call is active.
`CallProvider` calls `showCallForegroundNotification` when the call becomes active (and again when mute
changes) and `dismissCallForegroundNotification` when it ends; both go through
`NativeTricordarrModule.showCallNotification` / `dismissCallNotification` to `CallServiceController`.
The system counts the call duration from the start time, so nothing updates it each second. A tap opens
the app (the call UI is an overlay). The module methods are no-ops on iOS, where CallKit presents the call.

Both call notifications can end the call without JS. The ringing notification has Decline and Answer;
the in-call one has Hang Up. Decline and Hang Up go to `CallActionReceiver`, which stops ringing (and, for
Hang Up, stops `CallAudioEngine` and the service) before posting `/phone/decline/{callID}` for the
account the call belongs to. The server answers by sending `phoneCallEnded` to every socket of both
parties, which is how a running `CallProvider` on this device finds out (`callEndedRemotely`). Answer
cannot be native, because answering needs the JS phone socket: it opens the incoming call screen with
`?autoAnswer=true`, which answers once the call is ringing.

The ringing notification is a plain high-priority notification with actions, not `CallStyle`. Android
refuses a `CallStyle` notification unless it belongs to a foreground service or has a full-screen intent,
and a full-screen intent needs `USE_FULL_SCREEN_INTENT`, which the manifest removes. Play only grants it
to apps whose core function is calling or alarms.

`CallAudioEngine` (Android) owns the call's `AudioRecord` / `AudioTrack`, transient audio focus and
`MODE_IN_COMMUNICATION`, set before the streams exist and handed back when the call ends, so media that
the call paused resumes. It is a process singleton so `CallActionReceiver` can release the microphone;
`AudioEngineModule` is only the bridge to JS.

## iOS

One provider, a socket per account, same contract as Android (see "Accounts" above).

| Piece                            | Role                                                                                                                                                                                           |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `WebsocketNotifierGroup`         | The provider: one `WebsocketNotifier` per account, started, stopped and health-checked together. The local push extension runs one; the app runs another for when the extension is not active. |
| `WebsocketNotifier`              | One account's socket. Filters with that account's preferences, posts the notification, records the log entry, and persists its status per account in the App Group defaults.                   |
| `PushAccountConfig`              | Swift mirror of the JS `PushAccount`. The same dictionaries are stored in the `NEAppPushManager` provider configuration under `accounts`, which is how the extension gets them.                |
| `Notifications.syncPushAccounts` | Entry point from JS. Feeds the in-app group, saves the manager, and arbitrates between extension and in-app as before. An empty list disables the manager and stops everything.                |

- The extension only runs on the manager's `matchSSIDs`, which is the union of the synced accounts'
  `wifiNetworkNames` (each from its own server's profile). On a network only one server is on, the
  other accounts' sockets fail and retry on the healthcheck timer.
- The extension reads its accounts in `start()`. A changed provider configuration is expected to
  restart it; that has not been re-verified on a device since this became multi-account.
- A tap opens `tricordarr://<path>?account=<accountID>` (`Notifications.handleNotificationDeepLink`),
  which JS handles the same way as on Android.
- There is no Mark as Read action and no `Revoked` state on iOS. A rejected token keeps retrying on
  the healthcheck timer until JS stops syncing the account.
- `setupLocalPushManager` / `clearLocalPushManager` are gone; `syncPushAccounts` replaced them.

### Incoming calls

A call has to ring when the app is suspended, or not running at all, so on a device native code
reports it to CallKit; JavaScript is not needed for the ring.

- The push extension calls `reportIncomingCall(userInfo:)`. iOS launches or wakes the app and delivers
  the `userInfo` to the push manager's `NEAppPushDelegate` (`PushCallDelegate` in `Notifications.swift`). `AppDelegate` sets
  that delegate in `didFinishLaunching` (`IncomingCallReporter.install()` → `Notifications.appLaunched()`),
  because a background launch for a call gets there before JavaScript has synced anything. The in-app
  provider delivers the same `userInfo` through `Notifications.incomingCallHandler`.
- `IncomingCallReporter` (app target; TricordarrKit is linked into the extension and cannot reach
  RNCallKeep) sets RNCallKeep up natively and calls `+[RNCallKeep reportNewIncomingCall:...]` with the
  `userInfo` as `payload`. Its options must match `CALLKEEP_OPTIONS.ios` in `CallKitService.ts`.
- JavaScript takes the call over from RNCallKeep's `didDisplayIncomingCall` event (`CallKitService` →
  `CallProvider.receiveCall` with `alreadyDisplayed`). Events that fired before JavaScript was
  listening, a CallKit answer included, are replayed from `didLoadWithEvents`; an answer for a call
  that is not ringing in `CallProvider` yet is held until it is.
- The app's own socket still reports the call too when it is connected. `receiveCall` ignores the
  second report of a call ID, and CallKit refuses a UUID it already has, so whichever arrives first
  wins. The simulator has no `NEAppPush` and keeps the JavaScript-only path with the in-app screen.
- The `userInfo` carries the `accountID`. A call for an account other than the current one cannot be
  answered (the phone socket goes to the current account's server), so `CallProvider` ends it and
  says so.
- `NEAppPushProvider` cannot end a call. While the app is in the background its own socket handler is
  off, so the extension relays `phoneCallAnswered` and `phoneCallEnded` through `CallSignalRelay` (an
  App Group value plus a Darwin notification) and `IncomingCallReporter` ends the CallKit call if it
  is still ringing. A ring also times out after 60 seconds. `CallProvider` checks CallKit when the app
  returns to the foreground and stops ringing if the call is gone.

None of this runs on the simulator, so it can only be tested on a physical iPhone on a network whose
SSID matches the provider configuration. One thing in particular is unverified: React Native starts
when a scene connects (`ExpoAppSceneDelegate`). If iOS launches a killed app in the background for a
call without connecting a scene, the call rings and can be answered in CallKit, but no audio flows
until the app is opened and JavaScript starts.

### Chat sender avatars (communication notifications)

A chat event (`messaging: true`) that carries an `author` is posted as a communication notification:
`Notifications.communicationContent` builds an `INSendMessageIntent` with the author as sender (the event
title as group name), donates it, and posts `content.updating(from:)`. iOS then shows the sender's
avatar with the app icon as a badge, which is the closest match to Android's `MessagingStyle`.

- Needs the `com.apple.developer.usernotifications.communication` entitlement on the app and the
  extension (the _Communication Notifications_ capability on both App IDs and their profiles) and
  `INSendMessageIntent` in the app's `NSUserActivityTypes`. If the system refuses, the plain
  notification posts and the reason is logged.
- `NotificationAvatar.swift` supplies the image, with the same photo-or-letters rule and alias map as
  Android. FastImage's SDWebImage cache is in the app's own sandbox, which the extension cannot read,
  so photos have their own cache in the App Group container (`Library/Caches/NotificationAvatars`,
  file named by a hash of `userImage`, at most 200 files). Swiftarr image names are unique per upload,
  so cached files are never revalidated. A miss is one fetch capped at 4s.
- Each chat message is its own notification (`<accountID>:<contentID>:<uuid>`) in the chat's own
  thread (`threadIdentifier` `<accountID>:<contentID>`), so iOS stacks a chat's messages the way
  Messages does, where Android appends them to one `MessagingStyle` notification. Other types keep
  one notification per content, replaced by the next event. `userInfo` carries the `contentID`, and
  `cancelContentNotification` removes every notification of that content, so clearing a chat
  clears its whole stack.
- The avatar and the post run on `NotificationAvatar.queue`, a serial queue, so the socket's receive
  loop never waits on a fetch and posts stay in order.

## No notification library

There is no JS notification library. Android posts and handles taps natively (a tap is a `tricordarr://`
deep link); iOS does the same through `Notifications` in `TricordarrKit`. Channels and groups come from
`specs/NotificationEvents.json`, created by `PushChannels.kt`.
