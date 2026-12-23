# Images

The ship's network is slow, so an image loads as a thumbnail first. The full size follows a few seconds later, and there is
never a third request. People can turn thumbnails off in Settings.

Use `APIImage` for anything from the server. To add a photo that ships with the app, see
[Card Images](../../conventions/interface/card-images.md).

- **Images in a post must not change the row's height.** The height depends only on the width and the number of images, and
  is the same while loading, loaded or failed. [Chat List](chat-list.md) relies on it.
- **Every image on a post is shown.** The limit is only on posting.
- **Android release builds give bundled images a name, not a file.** React Native's `Image` can show that, but the lightbox
  can't. Pass the lightbox the original `require()` value.
