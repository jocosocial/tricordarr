# Dependencies

## References

- https://reactnative.directory/

## Deprecation

These modules are unsupported and need to go:

None!

## Transitive dependency overrides (security)

`package.json` uses npm `overrides` to force patched versions of vulnerable transitive dependencies:

- **diff** (pinned to 5.2.2): pulled in by `react-native-controlled-mentions`. Upstream still depends on vulnerable 5.0.0; the override resolves the DoS advisory (parsePatch/applyPatch). When the library updates its dependency range, the override can be removed.
- **uuid**, scoped to `xcode` (pinned to 11.1.1): `xcode` (a transitive dep of the Expo config-plugins toolchain) declares vulnerable `^7.0.3`. 11.1.1 fixes the buffer-bounds-check advisory (GHSA-w5hq-g745-h8pq); `xcode` only calls `uuid.v4()`, which is unchanged. Scoped to `xcode` specifically because the app also has a direct, already-patched `uuid@^14.0.1` dependency that a global override would conflict with. When `xcode` updates its range, the override can be removed.

## Pinned React Navigation

`@react-navigation/*` is pinned to exact versions (native 7.5.2, core 7.25.0 via `overrides`, bottom-tabs 7.22.0,
elements 2.9.46, native-stack 7.21.1, stack 7.12.2). Core 7.25.1 matches static path segments by position, so the
report link path `:contentType(forum|lfg/post|...)/report/:contentID` (a regex param containing a `/`) no longer
matches `/lfg/post/report/...`. `TestLinking`, `TestLinkTable`, `TestAppPaths` and `TestSiteRouteCoverage` catch it.
To upgrade, make those pass first (for instance one route entry per content type), then lift the pins and the
Dependabot ignore.

## Local patches

- **@shopify/flash-list** (pinned to exactly `2.3.3`, `patches/@shopify+flash-list+2.3.3.patch`): not an upstream backport. It changes prepend handling in FlashList's data-update path so that loading an older chat page does not move the viewport or remount the posts on screen (details in `docs/ChatList/README.md`). The new path is opt-in through `maintainVisibleContentPosition.anchorThroughDataUpdates`, which only `ChatList` passes; every other FlashList runs stock code. The version is pinned without a range because the patch edits 2.3.3 internals and a newer release would fail to apply or apply wrongly. To upgrade, re-port the patch to the new version and re-run the chat scenarios in `docs/ChatList/README.md` ("Scenario gate", especially 1, 2 and 7).

## Upstream fixes carried as patches

- **@mattermost/react-native-paste-input** (2.0.1, `patches/@mattermost+react-native-paste-input+2.0.1.patch`): applies three open upstream PRs, without which image paste into composers does nothing. Drop each part once a release includes it.
  - [#58](https://github.com/mattermost/react-native-paste-input/pull/58): Android long-press → Paste of an image produced no event; also stops the podspec from requiring `RCT_NEW_ARCH_ENABLED`, which RN 0.82+ no longer sets before autolinking.
  - [#55](https://github.com/mattermost/react-native-paste-input/pull/55): iOS never registered the input on Fabric (`__nativeTag` is undefined).
  - [#56](https://github.com/mattermost/react-native-paste-input/pull/56): iOS couldn't find the text view under Expo, because `setup` captured a `reactHost` that Expo creates later.
  - React Native 0.88 only forward-declares `RCTSurfacePresenterBridgeAdapter`, so the bridge-mode fallback in `PasteInputModule.mm` talks to the adapter through `id` instead of the class.
  - The package ships no Swift module, so `AppDelegate.swift` reaches `PasteInputModule.setup` through a declaration in `Tricordarr-Bridging-Header.h` rather than an `import`.
- **@d11/react-native-fast-image** (8.13.0, `patches/@d11+react-native-fast-image+8.13.0.patch`): besides its other changes, its typings made `ImageStyle` extend `FlexStyle` and `ShadowStyleIOS`, which React Native 0.88 no longer exports. The patch extends React Native's own `ImageStyle` instead. Without it every `FastImage` `style` prop fails to typecheck.
- **react-native-image-crop-picker** (0.52.0, `patches/react-native-image-crop-picker+0.52.0.patch`): turns the iOS camera flash off by default instead of leaving it on Auto.

## Device time zone

`react-native-localize` (`getTimeZone()`) supplies the device's current time zone for the Time Zone Warning
(`src/Libraries/Time/DeviceTime.ts`). The JS engine's own `Date` is not a safe source: on Android
`getTimezoneOffset()` stays at the value the process started with after the user changes the system zone, until the app
is restarted. `getTimeZone()` is a synchronous native call each time (Android `TimeZone.getDefault()`, iOS
`NSTimeZone localTimeZone`), so nothing is cached; the library has no change listener, so the app reads it on the
minute tick and on resume. It is a native module, so adding or upgrading it needs a native rebuild (autolinking, no
config plugin). Jest maps it to the library's own mock (`jest.config.js`), whose zone is `Europe/Paris` unless a test
sets one. The date and time pickers deliberately stay on the JS engine's local fields (see `wallClockToPickerDate`).

## Markdown rendering

Post Markdown is drawn by `react-native-enriched-markdown` (native text views, no WebView), through `MarkdownText`
(`src/Components/Text/MarkdownText.tsx`). It parses CommonMark and GFM but knows nothing about Swiftarr, so
`src/Libraries/Markdown/MarkdownPreprocess.ts` rewrites Swiftarr's syntax into plain Markdown first: custom emoji
(`:joco:`) become inline images, server-relative image paths become absolute, and search matches get `==` marks for
the highlight style. `@mentions` and `#hashtags` use the library's `linkRecognition`, and server-relative links are
resolved in `useMarkdownLinkHandler`. Raw HTML, including `<!-- comments -->`, is ignored by the library. Theme
mapping is `useMarkdownStyles`. It is a native module, so adding or upgrading it needs a native rebuild.

## PDF viewing

Holland America dining menus are PDFs, shown in the app by `react-native-pdf-renderer` (`PdfRendererView`), which draws
them with Android's `PdfRenderer` and iOS's PDFKit and has no third-party native dependencies. It reads local files
only, so `useHalMenuPdfQuery` (`src/Queries/Dining/DiningQueries.ts`) downloads a menu into the cache directory
(`dining-menus/`) first, under its hashed file name. On Android, text selection and links inside the PDF do not work.
It is a native module, so adding or upgrading it needs a native rebuild (and `pod install` on iOS).
