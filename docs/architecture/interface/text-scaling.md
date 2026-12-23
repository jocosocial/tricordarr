# Text Scaling

How the in-app Text Size setting behaves. The rules for writing components are in
[Text](../../conventions/interface/text.md).

- **The setting replaces the device's text size. It never multiplies it.** At Default the app follows the device. At any
  other stop, text is exactly that percentage of the app's own sizes.
- **100% is not the same as Default.** It is how someone with a large device setting gets the app at its normal size.
- **Content scales fully, and chrome is capped.** Tab labels, headers, badges and similar controls sit in fixed spaces.
- **Icons beside text grow with it.** Avatars, images, spacing and touch targets don't.
- **The Day Planner scales its grid with its text**, up to the same cap, so cards still fit their text.

OS font scaling stays on, and the app's font sizes are adjusted so the result comes out at the chosen size. A size that
skips the theme is therefore wrong at every setting except Default.

Paper hardcodes some text sizes and ignores the theme for them. That is why the app wraps some Paper components, and why
the wrapper must be used instead of the original.

Android 14 and later enlarge big text less than small text. When the device and the app are both above 100%, large text
there comes out slightly small. iOS is exact.

Check changes in Settings > Developers > Text Gallery.
