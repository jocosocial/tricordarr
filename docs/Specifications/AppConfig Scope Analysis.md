# AppConfig Scope Analysis

Analysis of the "effective" AppConfig introduced with multi-account support
([#664](https://github.com/jocosocial/tricordarr/pull/664)), written for
[issue #665](https://github.com/jocosocial/tricordarr/issues/665). Covers how config is stored,
read and written today, what is wrong with it, how Bluesky (`~/Projects/public/social-app`) scopes
the same kind of state, and a recommended structure with a work plan another agent can execute.
Written 2026-11-19 against `fae23856` (Tricordarr) and `ea0aa7ce` (Bluesky). Backwards
compatibility with stored data from earlier releases was explicitly not a constraint.

## Summary

The three kinds of data are real and should stay separate. What is fragile is the layer that
pretends they are one object, and the decision to scope every UI preference per account.

- **Keep** the account/session model, the `SessionStore` reducer with its write queue, and
  `ServerProfile` as a record of what a server told us.
- **Remove** the merged view: `EffectiveConfigProvider`, `getEffectiveConfig`, `splitAppConfig`,
  `mergeAppConfig`, and `DeviceConfig.defaultPreferences`.
- **Recommended structure:** one device-wide settings object for everything a person configures,
  a small per-account record for notification settings only, and the server profile read through
  its own hook. Each has its own hook and its own patch-style setter. See
  [Recommendation](#recommendation).
- **Two user-facing bugs need fixing whatever is decided.** Push-notification toggles are not
  saved, and on iOS the config handed to native code fails to decode, which stops the background
  push manager from being configured. See [Confirmed defects](#confirmed-defects).

## Current state

### Stores

| Store | Persisted as | Holds |
|---|---|---|
| `DeviceConfig` | AsyncStorage `APP_CONFIG_V3` | Everything not claimed by the other two, plus `defaultPreferences` |
| `AccountPreferences` | AsyncStorage `ACCOUNT_PREFS_V1_<accountID>` | Push toggles, mute, `markReadCancelPush`, `userPreferences.*`, `schedule.*`, `dismissWelcomeAboard`, `backgroundNotifications` |
| `ServerProfile` | AsyncStorage `SERVER_PROFILES_V1` (array) | Cruise dates, time zone, sched URL, ship code, canonical hostnames, wifi names, `dismissMinAccessWarning`, pre-registration mode |

`DeviceConfig` is loaded by `ConfigProvider`. The other two live in `SessionStore` next to
accounts, sessions and tokens.

### Read path

`EffectiveConfigProvider` calls `mergeAppConfig(deviceConfig, preferences, serverProfile)` and
publishes the result as `useConfig().appConfig`. 110 files call `useConfig()`. When the session has
no account, `preferences` is `deviceConfig.defaultPreferences`. Missing server fields are filled
from `defaultAppConfig`, whose cruise dates are from 2023.

### Write path

The 63 write sites (26 files) each pass a complete config, in all but one case as
`updateAppConfig({...appConfig, field: value})`. The provider splits that object three ways,
compares each part to its current value with `JSON.stringify`, and writes the parts that differ:

- changed preferences go to the current account, or to `defaultPreferences` if there is none;
- changed server fields go to the current session's `ServerProfile`, all eight at once;
- changed device fields replace the whole `DeviceConfig`.

`ClientSettingsProvider` separately mirrors `/client/settings` into the `ServerProfile`.

### Headless and native

- `getEffectiveConfig()` rebuilds the merge from storage. Its only caller is
  `src/Libraries/Network/Websockets.ts:31`, which reads `urlPrefix`, a device field that is never
  written. `docs/Accounts and Sessions.md` says workers, push managers and mark-as-read use it;
  they do not. `buildPushAccounts` does its own reads.
- `setAppConfig(JSON.stringify(appConfig))` sends the whole merged config to native on every
  change. Android ignores it (`NativeTricordarrModule.kt:87`). iOS decodes all of it into
  `AppConfigData` and reads two fields: `enableDeveloperOptions` and `fgsWorkerHealthTimer`.

## Confirmed defects

The first four were reproduced by running the real `EffectiveConfigProvider` in a throwaway Jest
test with React's hooks mocked as pass-throughs (the same idiom as `TestAppDrawer.tsx`). The fifth
was reproduced by compiling the real Swift structs and decoding the JSON the JS side produces.
Nothing here was checked on a device. See [How this was verified](#how-this-was-verified).

### 1. Push-notification toggles are not saved

Five screens flip a toggle by mutating the config in place:

```ts
let pushConfig = appConfig.pushNotifications;
(pushConfig[configKey] as boolean) = !appConfig.pushNotifications[configKey];
updateAppConfig({...appConfig, pushNotifications: pushConfig});
```

`mergeAppConfig` spreads the preferences object, so `appConfig.pushNotifications` is the same
object the store holds. By the time `updateAppConfig` compares old and new, both sides are the
mutated object, the JSON strings match, and nothing is dispatched or persisted. In the probe
`updateAccountPreferences` was called zero times; the same toggle written immutably called it once.
Because no new object is produced, `PushNotificationService` does not re-sync native either.

Call sites: `PushNotificationSettingsScreen.tsx:87` and `:97`, `EventSettingsScreen.tsx:180`,
`LfgSettingsScreen.tsx:44`, `ChatSettingsScreen.tsx:42`, `ForumSettingsScreen.tsx:58`. The mutation
predates #664; it was harmless when every write replaced the whole config.

On a fresh install the damage spreads. `defaultDeviceConfig.defaultPreferences.pushNotifications`
is the same object as the module-level `defaultAppConfig.pushNotifications`, and `signIn` hands
`deviceConfig.defaultPreferences` to a new account by reference, so one in-place flip changes the
defaults and every account seeded from them for the rest of that run.

### 2. iOS cannot decode the config

`ConfigStructs.swift:31` requires `schedule.defaultLfgList`. That field was removed from the JS
config on 2026-10-20 (`fc2bd884`, #648). Decoding the current payload fails with
`keyNotFound: defaultLfgList`; adding only that key makes it succeed. `AppConfig.shared` therefore
stays `nil`, and `Notifications.swift:390` returns before saving the `NEAppPushManager` settings.
The in-app sockets are set up before that guard and are not affected. This is unrelated to the
three-way split, but it is what a strict mirror of more than forty fields costs when native needs
two of them.

### 3. Writing one server field stores defaults for the others

Any server-field write through `updateAppConfig` sends all eight fields taken from the merged view.
If `/client/settings` has not been mirrored yet, the 2023 defaults are stored as if the server had
reported them. In the probe, setting `wifiNetworkNames` on a freshly seeded profile changed
`cruiseEndMs(profile)` from `undefined` to `2023-04-13`, which is what Android's `autoStartUntil`
is derived from. It corrects itself the next time client settings are mirrored. Reachable from
`OobeFinishScreen`, the iOS background-connection settings, and the min-access warning.

### 4. Whole-object writes can revert unrelated values

Because the setter takes a complete config, a caller holding an older `appConfig` writes back old
values for every field in the slice it touches. Two writes from one render lose the first. In the
probe, pairing an `appConfig` captured before the client-settings mirror with the current setter
caused a device-field write to also overwrite the server profile with 2023 dates.

This one is weaker than the others. An ordinary handler captures the config and the setter from
the same render, and then only the slice being written is at risk. No current call site was found
that mixes generations. It is a property of the API, not a live bug.

### 5. Persisted constants cannot be changed by a release

Seven fields are never written by any code: `serverUrl`, `preRegistrationServerUrl`, `urlPrefix`,
`oobeExpectedVersion`, `enableEasterEgg`, `apiClientConfig.requestTimeout` and
`apiClientConfig.serverSwitchGracePeriod`. They are still saved in `APP_CONFIG_V3`, and
`reviveDeviceConfig` lets the stored value win over the default. A release that changes one of
them, such as bumping `oobeExpectedVersion`, has no effect on existing installs. Found by reading,
not by test.

## Structural problems

These are the reasons the design feels nondeterministic, separate from the bugs above.

- **Where a write lands depends on runtime state.** The same toggle writes to the account when
  signed in and to the defaults that seed future accounts when not. Signing out shows older
  values. A second account does not inherit the first account's settings. This serves two people
  sharing a phone and works against one person with several accounts, which the issue calls the
  more typical case.
- **The destination is inferred, not stated.** No call site says which store it means. The
  provider works it out from a diff of two snapshots.
- **Types are defined by subtraction.** `DeviceConfig` is `Omit<AppConfig, server keys | account
  keys>`, so a new `AppConfig` field becomes device-scoped without anyone deciding that. A new
  server field must be listed by hand in `ServerConfigFields`, `ServerProfile`,
  `ServerProfileFields`, `pickServerProfileFields`, `pickProfileConfig`, the `splitAppConfig`
  destructure, and `defaultAppConfig`.
- **One group was split across two stores.** `schedule.enableLateDayFlip` was device-wide and the
  rest of `schedule` per account, so adjacent switches on the Event settings screen wrote to
  different places. The setting has since been removed: the day boundary hour comes from the
  server (`ClientSettingsData.dayBoundaryHour`, stored on the `ServerProfile`).
- **Server facts are presented as settings.** Cruise dates and the port time zone are not
  something a user configures, but they sit in the object that settings screens spread and write.
- **Resetting is partial.** `CriticalErrorView` calls `updateAppConfig(defaultAppConfig)`. When
  signed in that resets the active account and the active server's profile (to the 2023 defaults)
  and leaves `defaultPreferences` and every other account alone.
- **Two persistence disciplines.** Session writes are queued and `startPushProvider` waits for
  them. Device-config writes are fire-and-forget, yet `buildPushAccounts` reads device config from
  storage straight after. Whether that can misorder depends on AsyncStorage internals that were
  not checked.
- **The stale-source guard is not wired.** The reducer accepts `sourceSessionID` on
  `server-profile-updated`, but `SessionProvider.updateServerProfile` never passes it. A late
  client-settings response can recreate the profile of a server that boarding just retired.

## What Bluesky does

Bluesky supports multiple accounts and has no merged view.

| Scope | Where | Examples |
|---|---|---|
| Device | One validated blob, `src/state/persisted/schema.ts` | Color mode, languages, haptics, autoplay, in-app browser, embeds |
| Device | Typed key-value store, `src/storage` (`device`) | Font scale, developer mode, nudges already shown |
| Account, local | Same module, keyed by account (`account`) | Search history, last selected feed, recent GIFs, caches of server values |
| Account, server | `usePreferencesQuery` | Moderation, muted words, saved feeds, thread view |

Points that carry over:

- **UI preferences are device-wide even with several accounts.** Per-account local storage is
  limited to history and caches. Switching accounts does not change how the app looks or behaves.
- **Scope is part of the call.** `device.get(['fontScale'])` and `account.get([did, 'recentGifs'])`
  cannot be confused, and the type system rejects a missing scope.
- **Writes start from the store's current value.** `persisted.write(key, value)` merges into the
  in-memory state, not into a snapshot a component captured at render.
- **One hook per concern.** Each preference has its own provider with separate state and setter.
  Twelve nested providers is more than Tricordarr needs; the principle is what transfers.

What does not carry over: Bluesky can keep true per-account preferences on its server. Swiftarr
cannot (`UserPreferences` in `AppConfig.ts` already carries the note "Some day this should be a
part of Swiftarr"), so anything per-account has to be local.

Bluesky's native notification code is also worth noting. Its notification extension reads single
values such as `playSoundChat` (`modules/BlueskyNSE/NotificationService.swift:211`) that JS writes
one key at a time (`src/screens/Messages/Settings.tsx:136`). Native never receives a copy of the
whole preference state.

The same ideas appear as general practice: update functions that receive current state rather than
a captured copy (React state updaters, reducers), keeping server-owned data out of client settings
(the server-state and client-state distinction that TanStack Query is built on), persisting only
decisions a user made, and keeping a native bridge payload to what the native side reads.

## Options considered

| Option | What changes | What it leaves |
|---|---|---|
| Repair in place | Immutable toggles, patch setter inside the provider, sparse server writes, cloned defaults, small native payload | Hidden routing, sign-in-dependent write destination, subtraction types, split/merge code |
| Same three stores, separate hooks | No merged view; `useDeviceConfig`, `useAccountPreferences`, `useServerProfile` | Per-account UI preferences, seeding from defaults, anonymous edits changing the defaults |
| **Two scopes and a server cache** | UI preferences become device-wide; only notification settings stay per account; no merged view | Two people sharing a phone share UI preferences |
| One device blob | As above, with push toggles and mute device-wide too; `backgroundNotifications` moves to the account record | No per-account notification control at all |

Repairing in place is a legitimate choice and by far the smallest change. It fixes every confirmed
defect. It does not address what the issue is about: a reader still cannot tell from a call site
which store is being written, and the destination still depends on whether someone is signed in.

## Recommendation

Adopt **two scopes and a server cache**.

### Structure

| Piece | Hook | Stored | Written by |
|---|---|---|---|
| Settings (device-wide) | `useConfig()` | `APP_CONFIG_V4` | Settings screens |
| Notification settings (per account) | `useAccountNotifications()` | On the `Account` record | Notification settings screens |
| Server profile | `useServerProfile()` | `SERVER_PROFILES_V1` as now | `ClientSettingsProvider`; the few screens that override a server's values |
| Constants | plain imports | not stored | nobody |

`useConfig()` keeps its name, so most of the 110 consumers do not change. `AppConfig` becomes the
stored type instead of a view. Fields that move no longer exist on it, so the compiler finds every
reader that has to change: 19 files read server fields through `appConfig` and 8 read notification
fields.

### Where each field goes

| Destination | Fields |
|---|---|
| Settings | `accessibility.*`, `userPreferences.*`, all of `schedule.*`, `markReadCancelPush`, `dismissWelcomeAboard`, `skipThumbnails`, `imagePreloadDelaySeconds`, `manualTimeOffset`, timezone-warning flags, `enableBackgroundWorker`, `keepRunningAfterCruise`, `fgsWorkerHealthTimer`, polling settings, `logLevel`, developer flags, the tunable `apiClientConfig.*` values |
| Account notifications | `pushNotifications`, `muteNotifications`, `backgroundNotifications` |
| Server profile | `cruiseStartDateStr`, `cruiseLength`, `portTimeZoneID`, `dayBoundaryHour`, `schedBaseUrl`, `canonicalHostnames`, `shipCode`, `preRegistrationMode`, `preRegistrationOverride`, `installationID`, `wifiNetworkNames`, `dismissMinAccessWarning` |
| Constants | the seven never-written fields listed under defect 5 |

Reasons for the less obvious placements:

- **Notifications stay per account** because `selectPushAccounts` already passes each account its
  own toggles and mute time to native, and "which account may buzz this phone" is the one
  preference that differs between a personal and a moderator account as well as between two
  people.
- **`wifiNetworkNames` stays on the server profile.** Each server reports its own network, so the
  list is a fact about a server that the user may correct, the same kind of thing as
  `preRegistrationOverride`. Keeping it there means each server seeds only its own list, an edit
  applies to the server being viewed, and retiring a server at boarding removes its networks with
  it. iOS unions the lists of the accounts it is serving (`NotificationStructs.swift:253`), which
  already gives the right result for accounts on different servers. An earlier draft moved the
  list to device settings; a single list cannot tell which server a network came from, so it could
  not seed a second server or clean up after a retired one.
- **`dismissMinAccessWarning` stays on the server profile** for the same reason: it answers a
  warning about one server's access level and should not silence it on another.

The rule for the server profile is therefore: it holds what a server reported and local overrides
of those values. It is never part of the config object, and every write to it is a patch naming
the server and only the fields being changed.

### Write API

Setters take a patch and apply it to the store's current value. The four nested groups merge one
level deep.

```ts
updateAppConfig({schedule: {hidePastLfgs: true}});
updateAccountNotifications({pushNotifications: {forumMention: false}});
```

A caller cannot write back a field it did not name, which removes defects 3 and 4 by construction,
and there is no comparison step for an in-place mutation to defeat. Give device settings the same
store shape `SessionStore` already has (pure reduce, queued persistence, a `flush` that headless
readers can wait on) so the two no longer differ.

### Native and headless

- Replace the whole-config mirror with the two values iOS reads. The Swift struct shrinks to those
  two fields and can no longer drift when a UI setting is added or removed.
- Delete `getEffectiveConfig`. `Websockets.ts` imports `urlPrefix` as a constant.
- `buildPushAccounts` reads settings, accounts (which now carry their notification settings) and
  server profiles. It no longer needs a preferences lookup per account, and it takes each
  account's wifi names straight from its server's profile instead of from a merge.

### How the cases behave

| Case | Behaviour |
|---|---|
| One person, several accounts | UI and schedule preferences are the same everywhere. Each account has its own notification toggles. |
| Two people sharing a phone | Separate notification settings. Shared UI preferences. This is the cost of the design. |
| Anonymous session | Reads and writes settings like any other session. Has no notification settings to edit, so those controls are disabled. Nothing it does becomes a default for a future account. |
| New account | Starts from the fixed notification defaults, unless it replaces a session (next row). UI preferences are already in place. |
| Sign-in that replaces a session | A new account inherits the notification settings of the account whose session it replaces, in the same reduction. Today the only such case is boarding, where the pre-registration session is retired. An account that already has settings keeps them. |
| Boarding without an account | The pre-registration account's notification settings are deleted with it, because there is no account to receive them. A later sign-in starts from the fixed defaults. UI preferences are unaffected. |
| Accounts on different servers | Each server's profile carries its own wifi networks and cruise dates. Native gets each account's values from its own server. |
| Client settings not fetched yet | `useServerProfile()` fills gaps with defaults for reading. Storage stays sparse, so headless code can still tell "unknown" from "known". The seeded pre-registration assumption works as it does now. |

### What is deleted

`EffectiveConfigProvider.tsx`, `EffectiveConfig.ts`, the split, merge and pick functions in
`AppConfig.ts`, `DeviceConfig.defaultPreferences`, `SessionState.preferences` with its persistence
and loader code, the `ACCOUNT_PREFS_V1_*` keys, and the default-preference handling in
`SessionProvider.signIn` and `useOnboardingCommit.commitAnonymous`.

## Work plan

Each step leaves the app working.

1. **Fix the two bugs now**, independent of everything else.
   - [ ] Make the six in-place push toggles immutable.
   - [ ] Send native only `enableDeveloperOptions` and `fgsWorkerHealthTimer`; reduce
         `AppConfigData` to match. Confirm on a device that the push manager settings save.
2. **Take server facts out of `AppConfig`.**
   - [ ] Add `useServerProfile()` returning resolved values; move the 19 readers to it.
   - [ ] Cruise Settings, Schedule Import, the wifi network editors (`OobeFinishScreen`, iOS
         background-connection settings) and the min-access warning write through
         `updateServerProfile` with only the fields they change.
   - [ ] Pass `sourceSessionID` from `ClientSettingsProvider`.
   - [ ] Remove `ServerConfigFields` from `AppConfig` and the server half of split and merge.
3. **Collapse preferences.**
   - [ ] Move UI preferences into device settings.
   - [ ] Add notification settings to `Account`; add `useAccountNotifications()`; move the 8
         readers; disable the controls for anonymous sessions.
   - [ ] In `account-signed-in`, give a new account the notification settings of the account
         whose session it replaces (`boardFromSessionID`), replacing today's carry-over of all
         preferences. Remove the copy to `defaultPreferences` in `commitAnonymous`.
   - [ ] Delete `defaultPreferences`, `SessionState.preferences`, and the merged provider.
   - [ ] Bump the storage keys (`APP_CONFIG_V4`, `ACCOUNTS_V2`); old data is not read.
4. **Change the write API.**
   - [ ] Patch-style `updateAppConfig`; convert the 63 call sites.
   - [ ] Back device settings with a store that has a write queue and `flush`.
   - [ ] Move the seven constants out of the stored config.
5. **Tests and docs.**
   - [ ] Unit tests: a patch does not write fields it did not name; a toggle persists; server
         profile storage stays sparse.
   - [ ] Rewrite the Config section of `docs/Accounts and Sessions.md` and the map in
         `docs/Storage.md`.

## Decisions

Taken by the owner on 2026-11-19.

1. **Notification toggles are per account.** The "one device blob" option is not pursued.
2. **Mute is per account**, matching what native receives today.
3. **A sign-in that replaces a session copies notification settings** from the replaced session's
   account to the new one.
4. **`wifiNetworkNames` and `dismissMinAccessWarning` stay on the server profile**, because
   different servers report different networks. They are written as patches to that profile.

5. **Boarding without an account discards the pre-registration account's notification settings.**
   Today they become the defaults for the next sign-in. Keeping that would mean holding orphaned
   settings somewhere, which is the mechanism this change removes. A later sign-in starts from the
   fixed defaults.

## Review by other models

Three subagents on other models were used. None could see this analysis except where stated.

- **Independent design (Gemini 4 Neon).** Given the code, the issue text and the constraints, but
  no conclusions. It found the push-toggle and iOS decoding defects on its own and recommended the
  same structure as above. It added the unwired `sourceSessionID`, the unqueued device writes, the
  partial reset in `CriticalErrorView`, and that `CruiseSettingsScreen` writes a `cruiseStartDate`
  that the split discards. All four were checked against the code. The first three are included;
  the last is true but harmless, because the date string is written alongside it.
- **Adversarial review (GPT-5.6 Sol).** Given eight findings and a draft proposal and asked to
  knock them down. It confirmed seven. It called the stale-write finding overstated because the
  probe paired an old config with a new setter, which an ordinary handler does not do. That is
  correct and defect 4 is written accordingly. It argued that every defect can be repaired without
  removing the merged view and that touching this many call sites is the larger risk.
- **Field census (Grok 4.7).** Produced the per-field inventory of who writes and reads each
  field. The reader lists, the constants list, the `serverUrl` readers and the native reads were
  re-checked by search; the remaining rows were not.

The draft proposal made everything device-wide, including notification settings. Both reviewers
identified per-account notification settings as the one place where account scope has a concrete
purpose, and the recommendation changed to keep them.

## How this was verified

- **Probe test.** A temporary `__tests__/unit` file mocked `react` (`useCallback`, `useMemo` and
  `useEffect` as pass-throughs), `useDeviceConfig`, `useSession` and `NativeTricordarrModule`,
  called `EffectiveConfigProvider({children: null})`, and used the returned `value` as a consumer
  would. It ran the toggle code verbatim from `PushNotificationSettingsScreen` and counted calls to
  the mocked `updateAccountPreferences` and `updateServerProfile`. The file was deleted afterwards.
- **Swift decode.** `ConfigStructs.swift`, `UserPreferences.swift` and
  `NotificationEvents.generated.swift` were compiled with a small `main.swift` that decoded
  `JSON.stringify(mergeAppConfig(defaultDeviceConfig, reviveAccountPreferences({}), null))`.
- **By reading only:** the iOS consequence of a failed decode, defect 5, and everything under
  [Structural problems](#structural-problems).
- **Not checked:** behaviour on a device or simulator, what the switch shows after a dropped
  toggle, and AsyncStorage write ordering.
