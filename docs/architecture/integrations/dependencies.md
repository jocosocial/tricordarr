# Dependencies

What to know before upgrading or replacing a package. Look for packages that support our React Native version in the
[React Native Directory](https://reactnative.directory/).

## Forced versions

`overrides` in `package.json` replaces a dependency of a dependency, usually for a security fix. Check whether each is still
needed when you upgrade.

- **diff**: `react-native-controlled-mentions` asks for a version with a denial of service bug.

## Patches

The files are in `patches/`. How to update one is in [Native Code](../../conventions/structure/native-code.md#patches).

### Our own changes

- **@shopify/flash-list** (pinned to exactly `2.3.3`): keeps a chat still while an older page loads. Only `ChatList` turns
  it on, with `maintainVisibleContentPosition.anchorThroughDataUpdates`. It fixes two things:
  - FlashList picked a new row to hold in place in the middle of an update. That row's height was still a guess, so the
    content moved when it was measured. The patch keeps the old row until the next pass.
  - It gave the visible posts' cells to the new ones, so every post on screen reloaded its images. The patch moves the
    measured heights along with the posts.

  The patch changes FlashList's internals, so redo it for each new version and run the
  [chat scenarios](../../runbooks/testing/manual-checks.md#chat-scenarios).
- **react-native-paper**: changes to `Menu` and `Menu.Item`.
  - `bottomInset` and `topInset` keep a menu clear of our tab bar and the system bars, which Paper doesn't know about.
  - A menu reopened while it is still closing no longer gets stuck closed.
  - Long titles can wrap, and items accept a long press.
- **react-native-image-crop-picker**:
  - The iPhone camera's flash starts off instead of on Auto.
  - A GIF or WebP picked without cropping is returned as the original file, so it stays animated. The picker would
    otherwise turn it into a still JPEG.
- **react-navigation-header-buttons**: `HeaderButtons` accepts a `style`.
- **react-native-webview**: on an iPad, a tap on a header button no longer scrolls the page to its top. The package has no
  `scrollsToTop` prop. [Lists](../../conventions/interface/lists.md#tapping-the-status-bar) explains the problem.

### Until the package is fixed

- **@mattermost/react-native-paste-input**: without this, pasting an image into a post does nothing. It includes three pull
  requests. Remove each part when a release has it.
  - [#58](https://github.com/mattermost/react-native-paste-input/pull/58): pasting on Android
  - [#55](https://github.com/mattermost/react-native-paste-input/pull/55) and
    [#56](https://github.com/mattermost/react-native-paste-input/pull/56): pasting on iOS, and under Expo
- **@d11/react-native-fast-image**: types that work with React Native 0.88, a way to read an image's size, and no crash on
  an empty address.
- **@react-native-clipboard/clipboard**: fixes reading an image from the clipboard on Android.
- **node-ical**: works on Hermes, which doesn't support the newest regular expressions or Node's `crypto`.
- **react-native-hyperlink**: stops a React warning in development.

## Choices that aren't obvious

- **The phone's time zone comes from `react-native-localize`.** On Android, JavaScript's own `Date` keeps the zone the app
  started with until it is restarted. The package doesn't report changes, so the app checks every minute.
- **Posts are drawn by `react-native-enriched-markdown`**, which uses native text. It doesn't know Swiftarr's additions, such
  as custom emoji, so `src/Libraries/Markdown` turns them into ordinary Markdown first.
- **PDFs use `react-native-pdf-renderer`**, which adds no other native code. It only opens local files, so download them
  first.
