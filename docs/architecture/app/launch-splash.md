# Launch Splash

The launch splash stays on screen until the first screen is ready to show. A cold start goes from the splash straight
to the app, with nothing in between.

## Why it is held

Left alone, each platform removes its splash as soon as the app draws anything. That is long before there is a screen
to show: settings, the saved session and the query cache are still loading. People saw up to four things in a row on
Android: the system's icon splash, our logo, a "Loading..." spinner, then the app.

Android 12 and later always show the launcher icon as a splash, and an app can't turn that off. So a logo of our own
can only ever be a second splash. The one way to get a single splash is to keep the system's one up for longer.

## The flow

```mermaid
flowchart TD
    A[Android: system splash<br>launcher icon] --> H
    I[iOS: launch screen<br>logo] --> H
    H[Splash held<br>settings, session and cache load behind it]
    H -->|first screen is ready| S[The app]
    H -->|startup fails| E[Error screen]
    H -->|10 seconds pass| W[Whatever the app has drawn]
```

On iOS the system removes its launch screen when the app's window appears, so an identical copy covers the window until
the splash is released. The user can't tell the two apart.

## Guarantees

- **Every way startup can end releases the splash.** That is the first screen, or an error screen that replaces it. A
  new ending that forgets leaves the user waiting for the time limit. Use `hideSplash()` from `src/Libraries/Splash.ts`.
- **The hold starts before anything renders.** Started later, the splash is already gone.
- **A startup that hangs still reveals the app**, after the time limit. This can't help if JavaScript never runs at
  all.
- **The splash and the app's window share a background colour**, in light and dark mode, so releasing it doesn't flash.

## Why expo-splash-screen

We first held the splash with native code of our own on each platform. The library does the same thing, and someone
else keeps it working across OS releases. `ios/` and `android/` are maintained by hand, so its setup is in the Android
theme and `MainActivity`, not in an `app.json` plugin. See [Native Code](../../conventions/structure/native-code.md).
