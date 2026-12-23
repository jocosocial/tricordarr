# Accounts and Sessions

Prerequisite for multiple accounts ([#334](https://github.com/jocosocial/tricordarr/issues/334)). Reference implementation studied: Bluesky `social-app` (`src/state/session`). Notification identity (account in payloads and tags) and the native multi-socket background providers are described in [Notifications](notifications.md).

## Model

Three records and one pointer (`src/Structs/SessionStructs.ts`):

- **Account**: who. Deduped on `(normalized serverUrl, userID)`. `accountID` is a stable uuid used in storage keys. `status` is `signedIn`, `signedOut` (token cleared, row kept) or `revoked` (the server rejected the token). `accessLevel` is refreshed from whoami, not the login-time snapshot.
- **ServerProfile**: which server. Keyed on normalized `serverUrl`; the per-server fields that used to live in AppConfig (cruise dates, time zone, sched URL, wifi names, canonical hostnames, ...), and whether the server is in pre-registration mode.
- **Session**: the active context. `(serverUrl, accountID | null)`. `accountID === null` is anonymous browsing. The query cache file and query keys hang off `sessionID`.
- `LAST_SESSION_ID_V1` is the single pointer background code reads.

`normalizeServerUrl` (`src/Libraries/ServerUrl.ts`) is the canonical form: scheme and host lowercased, no path, no trailing slash. Use it wherever a server URL becomes an identity.

## Store

`SessionStore` + `useSyncExternalStore`, reducer in `SessionState.ts`. The reducer is pure: ids and timestamps arrive on the action. Persistence runs inside `dispatch` (`SessionPersistence.ts`), chained so writes land in order, and writes only the keys that changed. `flushSessionWrites()` resolves when queued writes are done; `startPushProvider` awaits it so it never reads a stale `LAST_SESSION_ID`.

Stale-source guard: an action produced asynchronously (whoami, a 401) carries the `sourceSessionID` it was produced for, and the reducer ignores it if that session is no longer current. A late response from account A cannot touch A after the user switched to B.

Context API: `useSession()` (`SessionContext.ts`). Notable: `signIn(serverUrl, token, {boardFromSessionID})`, `signOut(accountID?)`, `switchToAccount`, `switchToServer(serverUrl, {preserveNavigation, boardFromSessionID})`, `removeAccount`, `removeSession`. `switchToAccount` returns `'needs-login'` for a signed-out or revoked account instead of switching; `useAccountSwitcher` turns that into the login form pre-filled with `username@server`. A pending switch blocks further switches.

## SessionBoundaryProvider

`SessionBoundaryProvider` remounts everything beneath it on every session change. Each mount of `SwiftarrQueryClientProvider` creates its own `QueryClient`, persister (`query-cache-<sessionID>`) and axios clients from that session's account token and server, so cached data cannot cross sessions. Sockets, filters, selection state and navigation reset with it. `queryKeyExtraData` (`[sessionID, serverUrl, userID]`) stays so cache reducers remain correct even if two clients ever shared a cache.

Above the scope (device-scoped): Config, Session, Oobe, PreRegistration, Permissions, Theme, Navigation, Keyboard, Style, ErrorHandler, Snackbar. Below it everything that touches the API client, query cache or sockets. See [Navigation](../../conventions/navigation/navigation.md) for the navigator consequences.

Because the scope unmounts, anything that must outlive the old session happens in `SessionProvider` before the dispatch, not in the scope. The background push provider is not one of those: it is device-wide and keyed by account, and the new session's `PushNotificationService` re-syncs it.

## Flows

- **Login / Register**: take an explicit `serverUrl` (the route param, else the active session's), never `appConfig.serverUrl`. `POST /auth/login` on that server, site login for the webview cookie, then `signIn`, which reads whoami, upserts the account, finds or creates its session and switches. Logging in never signs anyone else out. Forgot Password/Username act on that same explicit server.
- **Create Alt Account** (Manage Account > Create Alt Account, `CreateAltAccountScreen`): `POST /user/add` as the signed-in account, which creates the alt on the server but does not log it in. The app then asks: **Add & Switch** (`signIn`, like any login), **Add** (`addAccount`) or **Not Now** (nothing on the device; log in later). `addAccount` is `signIn` without the switch: the `account-signed-in` action with `activate: false` stores the account, its token and its session and leaves the current session, anonymous or not, alone. Both choices log in with the password just entered and fetch the alt's site cookie with `fetchSiteCookie`, which does not install it: installing it would replace the current account's webview session. The cookie is stored with the account and `AccountCookieSync` installs it on a switch. At `MAX_ACCOUNTS` the choice is skipped and the alt is only created.
- **Switch**: dispatch, the scope remounts, `PushNotificationService` re-syncs the push provider's accounts, `AccountCookieSync` puts that account's webview cookie back, `AccountIdentitySync` keeps the account row current, `EffectiveConfigProvider` re-mirrors config to native, the caller toasts "Signed in as username".
- **Sign out (this device)** clears the token and the account's cookie and cache, keeps the row, and switches to the next most recently used signed-in account, else the anonymous session for the server. **Sign out all devices** also calls `/auth/logout`. **Remove** deletes the account, token, cookie, preferences and sessions (with cache files).
- **Server change**: `switchToServer` finds or creates the anonymous session for the server.
- **Pre-registration mode** is a property of the server, so it lives on its `ServerProfile` and every session on that server agrees. `preRegistrationMode` is the server's own `enablePreregistration`, mirrored from `/client/settings` by `ClientSettingsProvider` whenever that data changes; for a server nothing is known about yet, `SessionProvider` assumes it from whether the URL is the pre-registration server. `preRegistrationOverride` is a local decision that wins over it: the developer toggle and the banner's hidden disable (`setPreRegistrationOverride`; setting it to what the server reports clears it). Read it with `usePreRegistration()` or `isServerPreRegistration(profile)`.
- **401 on a token route** (a request that carried this session's token, not a maintenance-mode 401): `account-revoked` for that account, guarded by `sessionID`, and a snackbar "Your session for username was signed out. Tap to sign in again."
- **OOBE** completion is device-level (`APP_OOBE_COMPLETED_VERSION_V1`).
- **429 rate limit** (Swiftarr's auth limiter): repeated failed attempts lock a bucket for 15 minutes, doubling per lockout up to 24 hours. Login, Forgot Password, Forgot Username, Register and Change Password can all return `429` with a `Retry-After` header and a `reason` such as "Too many failed attempts. Try again in 15 minutes." Each of those screens renders `RateLimitWarningView` from its mutation's `error` and `submittedAt`, so the notice shows the server's message and, from `Retry-After`, when to try again. The mutation sets `meta.inlineRateLimitNotice` so `useTokenAuthMutation` and `usePublicMutation` skip the error snackbar for a 429 (see `docs/conventions/data/cache-and-state.md`, "429 notices"). The client enforces no lockout of its own: submit stays enabled and the next attempt clears the notice. Photostream uploads have a separate per-user limit that also answers 429, but with no `Retry-After`, so its notice has no retry time.

## The setup flow

First-run setup, boarding and Add Account are one flow (`OobeStackNavigator`) in three modes (`OnboardingMode` in `src/Types/RouteParams.ts`):

- **firstRun**: Welcome, Location, Server, Account, _commit_, Session, Permissions, Finish.
- **boarding**: Welcome Aboard (long-press the pre-registration banner), Server (pre-filled with the default, production, server), Account, _commit_, Session, Permissions, Finish.
- **addAccount**: Server, Account, _commit_, Session (Done returns to the app).

The Session step (`OobeSessionScreen`) shows what the commit produced: the signed-in account (username, server, access level) or anonymous browsing on the server. It is the confirmation for every mode, so setup never shows the "Signed in as" toast. It offers no account changes; those are in Settings > Accounts. Paths that commit nothing because the session is already the chosen one (proceeding anonymously on the current server, confirming the account on a re-run, signing in again to the active account) push the same step.

When boarding, the Account step passes the pre-registration account's username to the login form as its initial username, since people forget the one they registered with. A user who boards with a pre-registration account is not offered Create Account (or the text leading up to it), and the Log In text tells them they already have an account. One who boards anonymously sees all three options.

At the Account step, Create Account goes through Conduct (`RegisterConductScreen`) before Register; Log In and Proceed Without an Account skip it. Register outside the setup flow (the Today account menu) goes through the same screen in the Settings stack, so every account creation agrees to the server's code of conduct first.

Two rules hold it together:

1. **Nothing before the commit touches the session.** The server, account, conduct and register steps take an explicit `serverUrl` param and read that server directly (`useExplicitServerHealthStatus`, `useExplicitServerConductQuery`, built on `useExplicitOpenQuery` / `useExplicitPublicQuery`: a bare request with no token, never persisted, and kept out of the session's disruption error count). First run has no session at all until the commit; `useOpenQuery` and friends stay disabled without one, so nothing fires at a default server. Backing out of boarding or Add Account at any step leaves the app exactly as it was.
2. **The commit is one call**, `useOnboardingCommit(mode)`: `commitSignIn` (from `LoginScreen`, or `RecoveryKeyScreen` after a registration) or `commitAnonymous` ("Proceed Without an Account"). It is a normal `signIn` / `switchToServer`, plus what the mode adds.

What the modes add:

- Every mode sets `OobeProvider.resumeMode` to itself. The commit remounts the navigators; the root navigator then starts in the setup stack, which starts at the Session step instead of Welcome and hands it the mode. The flag is cleared by `oobeFinish`, or by the Session step's Done in **addAccount**.
- **boarding** passes `boardFromSessionID`. In the same reduction that activates the new session, the reducer's `retireServer` deletes every account, session and the profile of the server being left, and persistence deletes their tokens, cookies and cache files. This is the cutoff: after it there is no pre-registration session to switch back to and the banner is gone. A sign-in gives the new account the notification settings of the pre-registration account (`account-signed-in` with `boardFromSessionID`); proceeding without an account discards them, since there is no account to receive them, and a later sign-in starts from the fixed defaults. Device-wide settings are unaffected either way. Both ways of committing cut off. Boarding onto the server being left (a developer toggling pre-registration on one server) retires nothing.

A registration shows its recovery key _before_ signing in: `RegisterScreen` creates the user and gets a token, then hands both to `RecoveryKeyScreen` (`pendingSignIn`), and acknowledging the key commits. Signing in first would remount the navigators and the key would never be shown.

Forgot Password / Forgot Username take the login form's `serverUrl` the same way (`recoverAccountOnServer`, `lookupUsernameOnServer`), so they work at every login step, including boarding, where the active session is still the pre-registration one.

## Config

There is no merged config object. Three kinds of data each have their own home, hook and setter. See [Settings Belong to the Device](../../decisions/settings-scope.md) for the reasoning.

| Data                                                                                                                                                                                                                                                     | Hook                           | Stored                                           | Setter                              |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ | ------------------------------------------------ | ----------------------------------- |
| Settings: everything a person configures that is the same whichever account or server is in use (UI and schedule preferences, `markReadCancelPush`, `dismissWelcomeAboard`, worker/socket flags, developer flags, `logLevel`, tunable `apiClientConfig`) | `useConfig()` -> `appConfig`   | `APP_CONFIG_V4`, held by `DeviceConfigStore`     | `updateAppConfig(patch)`            |
| Notification settings: `pushNotifications`, `muteNotificationsUntil`, `backgroundNotifications`                                                                                                                                                          | `useAccountNotifications()`    | `notifications` on the `Account` (`ACCOUNTS_V2`) | `updateAccountNotifications(patch)` |
| Today screen cards the account hid or snoozed: `today` (`hidden`, `snoozedUntil`)                                                                                                                                                                         | `useTodaySettings()`, `useTodayCard(card)` | `today` on the `Account`                         | `updateAccountToday(patch)`         |
| Maintenance banner dismissal: `dismissMinAccessWarning`                                                                                                                                                                                                  | `useDismissMinAccessWarning()` | on the `Account`                                 | `setDismissMinAccessWarning(bool)`  |
| Server profile: what a server reported (cruise dates, time zone, sched URL, ship code, canonical hostnames, wifi networks) and the local override of it (`preRegistrationOverride`)                                                                      | `useServerProfile()`           | `SERVER_PROFILES_V1`                             | `updateServerProfile(patch)`        |
| Constants: `serverUrl`, `preRegistrationServerUrl`, `urlPrefix`, `oobeExpectedVersion`, `requestTimeout`, `serverSwitchGracePeriod`                                                                                                                      | `AppConstants` import          | not stored                                       | nobody                              |

Rules:

- **Setters take a patch** and apply it to the store's current value, so a caller cannot write back a field it did not name and two writes in one tick both land. `updateAppConfig` and `updateAccountNotifications` merge their nested groups (`schedule`, `userPreferences`, `accessibility`, `apiClientConfig`; `pushNotifications`) one level deep: `updateAppConfig({schedule: {hidePastLfgs: true}})`. Never mutate a config object in place; there is no comparison step that would notice.
- **UI preferences are device-wide**, as in Bluesky. Only notification settings are per account, because which account may buzz the phone is the one preference that differs between a personal and a moderator account. The maintenance banner dismissal is also per account (an anonymous session keeps it only while the banner stays mounted). An anonymous session has no account, so `useAccountNotifications().canEdit` is false and the controls are disabled.
- **The server profile stays sparse in storage.** `useServerProfile()` fills gaps with defaults (`resolveServerProfile`) for reading only, so headless code can tell "unknown" from "known". Writes name only the fields they change. Asynchronous writers (`ClientSettingsProvider`) pass `sourceSessionID` so a late response cannot recreate a retired server's profile.
- **A new account** starts from `defaultAccountNotifications()` (a fresh object each call). A sign-in that replaces a session (boarding) inherits that session's account's notification settings; an account the device already holds keeps its own.
- **Headless code** reads storage directly: `getAppConfig()` for settings, `SessionStorage.getAccounts()` (which carry their notification settings) and `getServerProfiles()`. Anything that reads right after a write waits on `flushAppConfigWrites()` / `flushSessionWrites()` first (`startPushProvider` does).
- **Native** is sent only what it reads. `setAppConfig` carries `enableDeveloperOptions` and `fgsWorkerHealthTimer` (iOS; Android ignores it), and `syncPushAccounts` carries each account's notification settings, token and server's wifi networks. Native never gets a copy of the whole config, so a UI setting added or removed in JS cannot break decoding there.

## No migration

Storage from before the account model (`SESSIONS_DATA_V1`, `APP_CONFIG_V2`) is not read, nor are `APP_CONFIG_V3`, `ACCOUNTS_V1`, `SESSIONS_V2` (sessions point at accounts, so they move together) and `ACCOUNT_PREFS_V1_<accountID>` from the earlier shape of the config. A device that has only those keys loads an empty account model and default device config, so it runs setup like a fresh install. `loadSessionData` reads `SESSIONS_V3` and friends, or returns an empty model.

## UI

Settings > Accounts (`AccountsSettingsScreen`): accounts with avatar, `username`, server, status badge ("Signed out", "Signed out remotely"), a check on the current one, a menu for Sign Out / Remove; Add Account (the setup flow in `addAccount` mode). Manage Account (`AccountManagementScreen`, from the Today header avatar menu) has Create Alt Account. Long-pressing the avatar in the Today header (or Switch Account in its menu) opens the quick-switch sheet. `SessionDetailsScreen` is a developer screen.

## Tests

`__tests__/unit/TestSessionReducer.ts`: reducer transitions, stale-source guards, boarding (the cutoff, notification settings carry-over and discard), persistence (including that removing an account deletes its token and cache file) and notification patches. `TestAppConfigPatch.ts`: the settings patch, `DeviceConfigStore` ordering and flush, account notification revival, and server profile resolution. `TestPushAccounts.ts`: which accounts native serves and what it is told.

## Open questions (decisions taken)

- Preferences: `userPreferences.*` and `schedule.*` are device-wide (the Config section). Two people sharing a phone share them, which is the cost of the design; they still have separate notification settings.
- `preRegistrationMode` is on `ServerProfile`, not `Session` (it was on `Session` in the first draft).
- No cap on accounts.
- `backgroundNotifications` (per account) defaults to on. The device-wide `keepRunningAfterCruise` (Android: let the worker restart itself on boot or app update after the cruise ends) defaults to off.
