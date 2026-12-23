# Running Flows

End-to-end flows live in `__tests__/e2e` and run on [Maestro](https://maestro.mobile.dev).

## Install Maestro

It needs a JDK.

```sh
curl -Ls "https://get.maestro.mobile.dev" | bash
```

Use this installer, not Homebrew. The Homebrew version fails when the Command Line Tools are older than Xcode.

## Before you start

1. A Swiftarr to test against. See [Test Server](test-server.md). A local one must listen on port 3050 to match the app's
   Emulator preset.
2. The app built and installed. For a real device, see [Physical Devices](physical-devices.md).
3. Metro running: `npx expo start --dev-client`.
4. Whatever the flow's header asks for. Most expect the app to be signed in, which `OOBE/Login.yaml` does.

`SetupApp.yaml` and any flow that uses it **wipe the app's data**, including the sign-in flows.

## Run one

```sh
# iOS
maestro test -e APP_ID=com.grantcohoe.tricordarr __tests__/e2e/Forum/ForumPostReply.yaml

# Android
maestro test -e APP_ID=com.tricordarr __tests__/e2e/Forum/ForumPostReply.yaml

# With more than one device running
maestro --device emulator-5554 test -e APP_ID=com.tricordarr <flow>.yaml
```

Every flow needs `APP_ID`. Its header comment lists the rest, passed the same way.

`METRO_URL` is Metro's address as the **device** sees it. The default works for simulators and emulators. For Android
hardware, run `adb reverse tcp:8081 tcp:8081` and use `http://localhost:8081`.

## If typing goes wrong on Android

- **The first text is lost.** The handwriting overlay swallowed it. Turn it off:
  `adb shell settings put secure stylus_handwriting_enabled 0`.
- **Hyphens turn into spaces.** Gboard is rewriting the text, usually on real devices. Switch to Maestro's keyboard. See
  [Device Settings](device-settings.md).

## If an "Allow USB debugging" prompt won't go away

The emulator uses a Google Play image. Create it from a `google_apis` image, not `google_apis_playstore`. Nothing can
dismiss that prompt automatically.

## Flows that need more than one run

- **KrakenTalk calls** need two Android emulators, one signed in as each person. Start the callee's flow first.
  `KrakenTalk/record-demo.sh` runs both and records the screen.
- **The queued event pair** needs a server you can stop. Run flow A with the server stopped, bring it back, then run flow
  B.
