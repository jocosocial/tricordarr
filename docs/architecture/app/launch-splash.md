# Launch Splash

The launch splash stays on screen until the first screen is ready to show. A cold start goes from the splash straight
to the app, with nothing in between.

## Why it is held

Left alone, each platform removes its splash as soon as the app draws anything. That is long before there is a screen
to show: settings, the saved session and the query cache are still loading. People saw up to four things in a row on
Android: the system's icon splash, our logo, a "Loading..." spinner, then the app.

Android 12 and later always show a system splash, and an app can't turn that off. An app chooses its icon and
background, and ours uses the launcher icon. So a logo in the app's own window is a second splash. To get a single
splash, keep the system's one up for longer.

## The flow

```mermaid
flowchart TD
    A[Android: system splash<br>launcher icon] --> H
    I[iOS: launch screen<br>logo] --> H
    H[Splash held<br>settings, session and cache load behind it]
    H -->|first navigator mounts| S[The app]
    H -->|startup fails| E[Error screen]
    H -->|time limit passes| W[Whatever the app has drawn]
```

On iOS the system removes its launch screen when the app's window appears, so an identical copy covers the window until
the splash is released. The user can't tell the two apart.

## Guarantees

- **Every way startup can end releases the splash.** That is the first screen, or an error screen that replaces it. A
  new ending that forgets leaves the user waiting for the time limit. Use `hideSplash()` from `src/Libraries/Splash.ts`.
- **The hold starts before anything renders.** Started later, the splash is already gone.
- **The splash is released when the first navigator mounts.** That is after everything it waits on has loaded, but it
  is not a promise that the screen has painted.
- **A startup that hangs still reveals the app**, after the time limit. The limit is counted from when the hold
  starts, which is after the JavaScript bundle has loaded, and it needs JavaScript to be running. What it reveals may
  be an empty screen, if startup is stuck before anything renders.
- **The splash and the app's window share a background colour**, in light and dark mode, so releasing it doesn't flash.

## Why expo-splash-screen

We first held the splash with native code of our own on each platform. The library does the same thing, and someone
else keeps it working across OS releases. `ios/` and `android/` are maintained by hand, so its setup is in the Android
theme and `MainActivity`, not in an `app.json` plugin. See [Native Code](../../conventions/structure/native-code.md).
