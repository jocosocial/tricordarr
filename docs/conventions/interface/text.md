# Text

Users can set their own text size, so every piece of text has to be able to grow.
[Text Scaling](../../architecture/interface/text-scaling.md) explains how the setting behaves.

- Never write a number for `fontSize`. Use the theme or `useStyles()`, or `useTextScale().toToken()` for a size they
  don't have.
- `styleDefaults.fontSize` is for text. An icon beside text uses `styleDefaults.iconSizeSmall`.
- Give text containers a `minHeight`, never a `height`.
- Put controls that sit in a fixed space, such as header buttons, inside `CappedTextScope`.
- Use our versions of Paper's badge, chip, helper text and list row: `AppBadge`, `AppChip`, `HelperText` and
  `BaseListItem`. Paper's own ignore the setting.

Check changes in Settings > Developers > Text Gallery.
