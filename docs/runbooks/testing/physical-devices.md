# Physical Devices

Get a development build of the app onto a physical device, Android or iOS. On both platforms one Expo
command builds, installs, and launches the app, and connects it to the local Metro dev server. There is no
separate build-only stage.

## Pick the device

Read `.fixtures/devices.local.json` (see `docs/runbooks/testing/devices.example.json` for the format). Use
`defaults.android` or `defaults.ios` depending on the platform, unless told otherwise. If the file is
missing, ask the user. Never write real device names or IDs into committed docs.

`.fixtures/` is a gitignored, local-only directory for test device data that must not be committed. The real
copy lives in the primary checkout; worktrees link to it. To create the file, copy the example into the
primary checkout's `.fixtures/` and fill in your devices:

```
mkdir -p .fixtures && cp docs/runbooks/testing/devices.example.json .fixtures/devices.local.json
```

If a worktree has no `.fixtures` (check with `ls -l .fixtures`), link it by hand from the worktree root. The
number of `../` is the worktree's depth below the primary checkout, three for `.worktrees/<repo>/<name>`:

```
ln -s ../../../.fixtures .fixtures
```

Each entry has a `name` and an `id`. On Android there is also an `expoDevice`: the model name that
`expo run:android --device` accepts (it rejects the wireless-debugging serial). `adb` takes the `id`. On iOS,
`expo run:ios --device` takes the `name` (a UDID also works). If `expoDevice` is missing, derive it from
`adb devices -l`: it is the `model:` value on the device's row.

## Dependencies

Before building, confirm `node_modules` matches `package.json` (`npm ls expo react-native`). A stale
`node_modules` (for example after pulling an SDK upgrade) fails the native build with confusing
errors such as a Kotlin metadata version mismatch.

- If it does not match, run `npm ci`. NEVER run `npm install`: it does not honor `package-lock.json` and
  rewrites it. See `docs/runbooks/releases/upgrading.md`.
- iOS only: after `npm ci`, or any native dependency change, run `npx pod-install`. Do not call
  `pod install` directly. See `docs/runbooks/releases/ios.md`. Android has no pod step.

## Android

### Check the device

Confirm it is connected and in the `device` state (`offline` and `unauthorized` are not usable):

```
adb devices -l
```

Wireless debugging serials look like `adb-<SERIAL>-<SUFFIX>._adb-tls-connect._tcp`, but the same phone can
show up as an `IP:port` pair instead. If the stored `id` is not listed, match on the model before giving up.

### Prepare the device

One-time device setup (stay awake, the Maestro input method, and so on) is in `docs/runbooks/testing/device-settings.md`. Check
it has been applied before running any flow that types text.

- Wake it: `adb -s <id> shell input keyevent KEYCODE_WAKEUP`. Prefer this over Maestro's `pressKey: Power`,
  which toggles the screen and can turn it off.
- Dismiss the lock screen (only works when no PIN is set): `adb -s <id> shell wm dismiss-keyguard`
- A screenshot taken immediately after waking can come back black while the display powers on. Wait a
  moment and take it again before concluding the device is not ready.
- Keeping the screen awake for a whole run (raising the screen timeout) is in `docs/runbooks/testing/device-settings.md`.

### Build, install, and launch

From the repository root:

```
npx expo run:android --device "<expoDevice>"
```

- `<expoDevice>` is the `expoDevice` from `.fixtures/devices.local.json`, not the `id`.
- Builds the debug variant, installs it, launches it, and starts Metro if one is not already running. An
  existing install is replaced in place and keeps its data.
- The first build is long. The command stays attached to Metro after launch, so run it in the background
  and do not wait for it to exit. It is "done" when the app has launched on the device.
- Only one build at a time per worktree.
- Completion check for a log you are redirecting to a file: `grep -E 'BUILD SUCCESSFUL|Installing|INSTALL_FAILED|CommandError'`.
  Do not grep for just `error`; Gradle task names contain it. A cached build is about two minutes.
- Metro's file watcher can miss edits in a nested `.worktrees` checkout. If JS changes do not show up, restart
  Metro with `--clear` and check the served bundle, rather than assuming the code is wrong.

#### Version code check (do this BEFORE building)

A build can only replace an install whose version code is the same or older. If the device has a newer
build (for example from an EAS build or another branch), the install fails with
`INSTALL_FAILED_VERSION_DOWNGRADE`, and only after the whole build has run. Catch it first:

```
adb -s <id> shell dumpsys package com.tricordarr | grep -m1 versionCode   # installed on the device
grep -n versionCode android/app/build.gradle                              # what this checkout builds
```

- Not installed, or installed is less than or equal to the checkout's: carry on.
- Installed is greater than the checkout's: the install will fail. Uninstall first (below).

#### Uninstalling

Uninstalling deletes the app's data on the device. For a device listed in `.fixtures/devices.local.json`, that is
pre-approved when it is needed to resolve a version downgrade: run
`adb -s <id> uninstall com.tricordarr` on that device only, then rerun the command. Confirm the package with
`adb -s <id> shell pm list packages | grep tricordarr` if unsure, and say in your report that you did it.

This does not extend to any device that is not in `.fixtures/devices.local.json`, or to a signature mismatch
(`INSTALL_FAILED_UPDATE_INCOMPATIBLE`). For those, stop and ask the user, naming the device and the exact
error, and uninstall only on an explicit yes.

## iOS

```
npx expo run:ios --scheme Development --device "<name>"
```

- `<name>` is the `name` from `.fixtures/devices.local.json` (a simulator name or a connected hardware device name).
  A UDID also works.
- `--scheme Development` selects the development scheme.
- Builds, installs, launches, and starts Metro if one is not already running. Same long-running behavior as
  Android: run it in the background and treat "the app launched" as done.
- Always pass `--device`; without it the command prompts interactively.

### Hardware devices

The device must be connected, unlocked, trusted, and have Developer Mode on. Signing must be set up in
Xcode for the Development scheme. If the build fails on signing or provisioning, stop and ask the user;
do not change signing settings.

### Simulators

The simulator must be booted. Confirm with `xcrun simctl list devices booted`, and boot it with
`xcrun simctl boot <id>` if not.

## Metro

Both commands start Metro and point the app at it, so nothing extra is needed for the normal case. If the
app launches but cannot load the bundle, check that Metro is actually running and reachable from the
device. A device stuck on a white screen is usually trying to reach the wrong Metro address.

Maestro flows launch the app and connect it to Metro themselves (`SetupApp.yaml`), so they need `METRO_URL`
set to Metro as the device sees it (see `docs/Testing.md`, "Flow environment variables"). For Android hardware
that is `http://localhost:8081` with `adb -s <id> reverse tcp:8081 tcp:8081`. That combination is what has
worked in testing. It has not been checked whether `expo run:android` already sets up the reverse for Metro
by itself, so add it anyway; it is harmless. Without it the flow's fallback address (`10.0.2.2`) only exists
inside an emulator. `adb reverse` mappings are lost when the device disconnects.

## Verify

Installing is not verifying. Look at the app on the device:

1. Maestro `list_devices`, then `take_screenshot` with the device `id`.
2. Both platforms launch the app as part of the command, so screenshot directly; use `inspect_screen` if
   you need the view hierarchy.

## Cleanup

Restore any device setting you changed, using the table in `docs/runbooks/testing/device-settings.md`. Remove any `adb reverse`
mapping you added (`adb -s <id> reverse --remove tcp:<port>`), and stop a Metro or ngrok process you started.
