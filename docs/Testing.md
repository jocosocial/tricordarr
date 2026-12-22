Testing
=======

There is no CI for tests yet — typecheck and lint run on pull requests, but unit and
end-to-end tests only run where you run them. Please exercise both locally before opening
a PR.

```bash
npm test        # unit tests (Jest)
npm run typecheck
npm run lint
```

Jest pins the process time zone to UTC (`jest.global-setup.js`), so results do not depend on your
machine's zone. A test that needs a specific zone passes it explicitly (e.g. `America/New_York`).

A test that needs the device (process) zone to be something else, to prove code ignores it, cannot set
`process.env.TZ` itself: a test's `process.env` is a copy. Put this docblock at the top of the test file and wrap the
body in `withDeviceZone` (`tests/fixtures/ShipTimeTables.ts`), which sets the zone through the environment, asserts it
took effect, and restores it. The 2022 and 2027 zone tables are in the same file.

```ts
/**
 * @jest-environment <rootDir>/tests/environments/DeviceZoneEnvironment.js
 */
```

For agents
----------

Generated code is not finished until it passes the same checks CI runs. `.github/workflows/lint.yml`
runs on every pull request and gates on exactly two things — a project-wide typecheck, and eslint
over the changed `.ts`/`.tsx`/`.js`/`.jsx` files. Reproduce both locally before reporting work
complete:

```bash
npm run typecheck
npm run lint
```

`npm run lint` is `eslint .`, a superset of CI's `npx eslint <changed files>`, so passing locally
means passing in CI.

Use `npm run typecheck` rather than a bare `npx tsc --noEmit`. The script behind it
(`scripts/tsc-errors-by-src-dir.sh`) runs tsc across the whole project but only reports — and only
fails on — errors under `src/`. A bare tsc additionally surfaces errors from `node_modules` and
`__tests__/` that CI does not gate on, including a pre-existing type error in
`__tests__/unit/TestScheduleMarker.ts`. Don't attribute those to your change, and don't edit
unrelated code to silence them.

`npm test` is not run by CI at all. Run it anyway, and check any failure against a clean tree
before assuming you caused it.

End-to-end
----------

End-to-end flows live in `__tests__/e2e/` and run on
[Maestro](https://maestro.mobile.dev). Install it with the official installer
(`curl -Ls "https://get.maestro.mobile.dev" | bash`), which needs a JDK and drops into
`~/.maestro/bin`. The Homebrew formula fails if your Command Line Tools are older than
your Xcode.

Flows drive a real app against a real server, so before running them you need a
[swiftarr](https://github.com/jocosocial/swiftarr) instance, the app built and installed
on a simulator or emulator, Metro running (`npx expo start --dev-client`), and the app
signed in. The `Emulator` server preset points at port `3050`, so set `SWIFTARR_PORT=3050`
in your swiftarr `development.env` if you want that preset to work.

```bash
# iOS
maestro test -e APP_ID=com.grantcohoe.tricordarr __tests__/e2e/Forum/ForumPostReply.yaml

# Android — note the different app ID
maestro test -e APP_ID=com.tricordarr __tests__/e2e/Forum/ForumPostReply.yaml

# With both a simulator and an emulator running, name the target
maestro --device emulator-5554 test -e APP_ID=com.tricordarr <flow>.yaml
```

Flow environment variables
--------------------------

Pass these with `-e NAME=value` (CLI) or the `env` argument of the Maestro MCP `run` tool. Each flow
also lists the variables it reads in its header comment; keep the two in sync.

| Variable | Used by | Meaning |
| -------- | ------- | ------- |
| `APP_ID` | every flow | Required. `com.grantcohoe.tricordarr` (iOS) or `com.tricordarr` (Android). |
| `METRO_URL` | `SetupApp.yaml` | Optional. Metro as the device sees it. Empty means `http://localhost:8081` on iOS and `http://10.0.2.2:8081` on Android (emulator only). Use `http://localhost:8081` on Android hardware with `adb reverse tcp:8081 tcp:8081`. |
| `METRO_HOST`, `EVENT_ID`, `EVENT_TITLE` | `Navigation/Back*.yaml` | `METRO_HOST`: Metro as the host machine sees it (default `http://localhost:8081`); the flows reload the bundle through it to simulate a cold start with a link, since the dev client launcher swallows a real one. `EVENT_ID`, `EVENT_TITLE`: an event's UUID and its title, for the link flows. Android dev builds only. `Navigation/BackOobe.yaml` wipes the app's data (it starts with `SetupApp.yaml`), so sign in again afterwards, as does `Navigation/BackPreRegistration.yaml`. `Navigation/BackReleaseColdStart.yaml` is the exception to the dev-build rule: it needs a standalone build (e.g. `build/Tricordarr-development.apk`), which refuses `http://` servers, so sign in to an https server first and pass `EVENT_ID`/`EVENT_TITLE` from it; it does a true cold start with `stopApp` + `openLink`. |
| `FORUM_CATEGORY`, `FORUM_THREAD` | `Navigation/BackOverlay*.yaml` (via `subflows/OpenOverlayThread.yaml`) | Optional. Default `General` and `Back overlay test thread`. The thread must exist, be started by a user other than the signed-in one (React is off on your own posts), and have an image on its first post. Seed it with `Navigation/seed/seedOverlayThread.sh [server]` (heidi, `password`; refuses a non-local server) against a local Swiftarr before the first run; the flows only read it and can be repeated. They cover Back with the lightbox, a bottom sheet (emoji picker), the post long-press menu and the keyboard open: Back closes only the overlay, and a second Back pops the thread. |
| `SERVER_URL` | `OOBE/subflows/ServerSetup.yaml` | Optional. Full server URL entered under "Other". Empty means the Emulator preset (simulators and Android emulators only). |
| `TWITARR_USER`, `TWITARR_PASSWORD` | `OOBE/Login.yaml` | Account to sign in with. |
| `TWITARR_CREATE_USER`, `TWITARR_PASSWORD`, `TWITARR_REG_CODE` | `OOBE/Register.yaml` | Account to create, and the registration code. Each Register run uses up one registration code; see `docs/Device Farm/Local Swiftarr Database.md`. |
| `TWITARR_USER`, `TWITARR_PASSWORD` | `Accounts/Logout.yaml`, `Accounts/AddSwitchRemove.yaml` | The signed-in account (they start with `OOBE/Login.yaml`). |
| `TWITARR_USER2`, `TWITARR_PASSWORD2` | `Accounts/AddSwitchRemove.yaml` | A second existing account to add, switch to and remove. It must already exist on the server, so the flow can repeat without using registration codes. |
| `TWITARR_USER`, `TWITARR_PASSWORD` | `Accounts/CreateAltAccount.yaml` | The parent account the alt is created under. Swiftarr allows 6 alts per parent by default, and each run uses one. |
| `TWITARR_ALT_USER`, `TWITARR_ALT_PASSWORD` | `Accounts/CreateAltAccount.yaml` | The alt to create. The username must be unused on the server, so pass a fresh one each run. |
| `PERSONAL_EVENT_TITLE` | `Schedule/PersonalEventQueueOutageA.yaml`, `Schedule/PersonalEventQueueOutageB.yaml`, `Schedule/PersonalEventShipTime.yaml` | Optional. Title of the private event the pair queues and then watches being sent (both flows must get the same value), or that the ship time flow creates and edits. |
| `CALLEE_USER`, `HOLD_SECONDS` | `KrakenTalk/KrakenTalkBackgroundCallCaller.yaml` | `CALLEE_USER` is required: the account to call. `HOLD_SECONDS` is optional (default 8): how long to stay on the notification shade. Android only. |
| `SERVER_URL`, `TWITARR_USER`, `TWITARR_PASSWORD`, `CALLER_USER` | `KrakenTalk/KrakenTalkBackgroundCallCallee.yaml`, `KrakenTalk/subflows/FavoriteCaller.yaml` | The callee's account and server (the flow favorites `CALLER_USER` through the API first, since you can only call someone who has favorited you) and the account that will call. |
| `LFG_TITLE`, `DAY`, `LABEL`, `TIME_TEXT`, `SHOWN` | `Schedule/LfgShipTime.yaml` | Optional. Title of the LFG; the day of February 2027 (20-27, default 21); the expected ship time label (`GMT-4` or `GMT-5`); a regex for the time button text; the start the detail screen shows. See the flow's header. Needs a server on the 2027 zone table. |

The `KrakenTalk` pair needs two Android emulators, one signed in as the caller and one as the callee (an incoming call
on Android is a notification, so the callee flow answers from the shade). Start the callee flow, then the caller flow;
`KrakenTalk/record-demo.sh <caller-device> <callee-device>` runs both and records the caller's screen with
`adb shell screenrecord` (the Google Play microphone foreground service demo). Only one call per account can exist on
the server: if a run dies mid-call, force-stop the app on both devices before rerunning, or the next call is silently
dropped by the server and the callee's Answer closes at once.

`OOBE/Anonymous.yaml` and `Navigation/DrawerDestinations.yaml` need only `APP_ID` (plus the optional ones above; the latter expects a signed-in app and runs on the phone bottom bar and the tablet rail). Note that `SetupApp.yaml` launches
with `clearState: true`, so every run wipes the app's data. The `Schedule/PersonalEventQueueOutage` pair needs a
Swiftarr you can make unreachable between steps: stop or pause it, run flow A, bring it back, run flow B. Each
flow's header has the details. For running flows on Device Farm devices, see
`docs/Device Farm/Server Selection.md`.

On Android hardware, typing is unreliable with Gboard as the active keyboard (it can rewrite hyphens as spaces
when Maestro types key by key). Switch the device to Maestro's own input method first; see
`docs/Device Farm/Device Configuration.md`.

Two things that will save you time. On Android, use an AVD built from a **non-Play**
system image (`google_apis`, not `google_apis_playstore`); Play images set
`ro.adb.secure=1` and pop an "Allow USB debugging" dialog that nothing can dismiss
programmatically, because every tool you would use goes through adb. Also disable the
system handwriting overlay, which otherwise swallows the first `inputText`:
`adb shell settings put secure stylus_handwriting_enabled 0`.

A flow that passes is not automatically a flow that tests anything. Before trusting a new
one, break the code it covers and confirm it fails — assertions that match any visible
text will happily match rendered content instead of the widget you meant.

testID
------

Form fields and interactive buttons take a required `testID` (or `testIDPrefix` for image pickers). Maestro maps that to `id:`.

Pattern: `{formOrScreen}{Control}-{kind}`

- Stem is alphanumeric camelCase. Strip spaces and punctuation the same way OOBE buttons do (`oobeIAgree-button` from "I Agree").
- Unique per form or component, not globally. Shared forms keep one ID; only one instance is on screen at a time.
- Put `testID` on the tappable/editable control (Paper `Button` / `TextInput` / `Switch` / `FAB` / `IconButton`, community `Slider`, RNGH `RectButton`), not an outer `View`.

Kinds:

- `input` — text, search, chips search
- `button` — `PrimaryActionButton`, pickers, swipe actions, segmented, schedule chips, image actions
- `switch` — `BooleanField`
- `slider` — `SliderField`
- `fab` — FABs and FAB group actions
- `headerButton` — header `Item`s
- `text` — read-only text a flow asserts on, such as a call's status or timer (`krakenTalkCallStatus-text`)
- `message` — long-pressable message bubbles (`MessageView`). Unlike the others this is
  not unique on screen; every message in a list shares the value, so flows pick one with
  Maestro's `index`.

Examples: `loginUsername-input`, `loginSubmit-button`, `serverChoice-button`, `oobeNext-button`, `seamailCreate-fab`, `headerEdit-headerButton`, `forumThreadFavorite-button`.

Special cases:

- `ImageButtons` take `testIDPrefix` and emit `{prefix}Attach-button`, `{prefix}Take-button`, `{prefix}Delete-button`.
- `OobeButtonsView` generates IDs from the label (`oobeIAgree-button`, `oobeNext-button`).
- `StringChipsField` uses the field `testID` for the input and `{stem}Add-button` for the add control.

Maestro:

```yaml
- tapOn:
    id: 'loginSubmit-button'
```

Manual test cases
------------------

Checklist of manual QA cases not yet covered by automated tests.

### Account
#### Registration
* Create account
* Login
* Forgot password
* Forgot username

#### Self Profile
* Edit
* Upload Photo
* delete photo
* change photo
* profile link to forums
* profile link to forum posts for moderators

#### Manage
* change username
* change password
* logout device
* logout all

### Drawer
* directory search

#### User Profile
* view
* favorite / unfavorite
* create private note
* edit private note
* delete private note
* block / unblock
* mute / unmute
* report
* start seamail with user

#### Navigation
* board games
* karaoke
* lighter
* themes
  * view theme
* deck map
  * change decks
* time zone check
* FAQ
* Code of Conduct
* About Twitarr
* About Tricordarr
* Web UI

### Today Screen
* Account Management (see actions above)
* Theme card view theme
* Announcement
* Next event if present
  * tap opens event

### Settings
* Your account (same as above)
* server url
  * healthcheck
  * change signs you out
* change push notifications
  * enable / disable all
* background worker
  * enable / disable
  * start/stop (Android)
  * keep running after the cruise (Android)
  * notify when not active
  * change healthcheck interval (iOS)
* polling
  * enable / disable
  * change poll interval
* content
<!-- Pick it up here -->

### Forums
* Mentioned notification opens the mentions page and clears the unread

### Schedule
* favorite event (should also update UND)
* unfavorite event (should also update UND)

### Outbox (offline Seamail, LFG and private event creation)
* Create a Seamail and an LFG while unreachable: each offers Queue to Send / Save as Draft, is listed under Drafts & Pending with the right label, reopens prefilled from Edit (the Seamail with its message), and sends on recovery
* A Seamail queued while posting as moderator or TwitarrTeam arrives as that user
* Save a private event while the server hangs (not yet marked disrupted): after the timeout the prompt offers only Queue to Send and Keep Editing
* Save as Draft: listed under Drafts, no badge, not sent after the server returns until Send Now
* Edit a draft or a never-attempted queued event: the form reopens prefilled, and saving replaces the item
* An event whose last send got no answer has Edit disabled and is sent once when the server returns
* Kill and relaunch the app with something queued: it is still listed and still sends
* Queued events show "Not Sent" on the Schedule day list and the Day Planner; drafts do not
* Sign out with something queued: it is gone after signing back in
* Swipe actions on Drafts & Pending: Send Now, Edit and Discard on unsent events; Discard on reply drafts (the composer in that thread opens empty afterwards)
* Tablet: the yellow count shows on the Schedule row of the drawer and rail
* The gear in the Drafts & Pending header opens Query Client settings; both list sections always show, with an empty message when they have nothing
* Queue When Offline (Settings > Query Client) off: saving while unreachable fails with the usual error and no prompt
* Turning Queue When Offline off with items waiting asks first, then discards them and keeps drafts; the badge and Not Sent cards go away

### LFG
* favorite / unfavorite
* Favorites filter on the Joined and Owned lists returns the starred set
* unfavoriting with the Favorites filter active removes the row from the list
* favorite is unavailable while muted, and mute is unavailable while favorited

### Seamail
* favorite / unfavorite a conversation via the list swipe
* Favorites filter returns the starred set

### Socket Events
* new announcement generates notification
  * tapping notification opens home screen with announcement

### Text size
* Settings > Appearance > Text Size: dragging the slider resizes the preview live; the app changes on release
* Default follows the device text size; 100% overrides a large device text size
* At 150% and 200%: tab bar and header keep their height, chips and badges stop at 130%, nothing is clipped on the
  Today, schedule, Day Planner, Seamail, forum thread and form screens, phone and tablet, both orientations
* Settings > Developers > Text Gallery lists every Paper variant with its expected and measured size
