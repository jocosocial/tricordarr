# Text Scaling

The in-app Text Size setting (issue #456), at Settings > Appearance > Text.

## Decisions

- The app setting replaces the device text size; they never multiply. At Default the app follows the device exactly as
  it did before the setting existed. Off Default, text renders at exactly the chosen percentage of the app's base sizes.
- Stops: Default, 100%, 115%, 130%, 150%, 180%, 200% (the Android 14 font scale stops). 100% stays because it is the
  only way for someone with a large device setting to get the app at base size.
- Chrome (tab labels, header titles and buttons, rail, drawer, badges, chips, segmented buttons, FABs) is capped at
  130%. Tab labels stop at 120% because they sit in a fixed 16pt box. Bars keep their heights. Content scales fully.
- Inline icons grow with the text. Avatars, spacing, images and touch targets do not change.
- The Day Planner is a dense visual: its text is capped at 130% and its geometry (row height, minimum card height, time
  column width, the Today planner viewport) scales by the same factor (`getDayPlannerMetrics`).

## Mechanism

OS font scaling stays on everywhere and the font tokens are compensated. With `deviceScale` from the OS and the chosen
`appScale`, every token is `base * appScale / deviceScale`, so the OS multiplies it back to `base * appScale`. At
Default the factor is 1. `createTextScale` (`src/Libraries/TextScale.ts`) builds the helpers; `TextScaleProvider`
publishes them (`useTextScale()`), `ThemeProvider` scales the Paper fonts, and `StyleProvider` scales `fontSize`,
`fontSizeDefault`, `fontSizeLabel`, `fontSizeHelper`, `fontSizeNative`, `emoji` and the header title.

Things Paper hardcodes and ignores `theme.fonts` for are handled by wrappers: `BaseListItem` (List.Item title 16 and
description 14), `HelperText`, `AppBadge`, and tab labels (`AppBottomTabBar` overrides `labelMedium`, compensating by
`min(deviceScale, 1)` because Paper pins the label multiplier at 1). `CappedTextScope` re-provides the Paper theme, app
theme, text scale and styles with the chrome cap for a subtree.

Vector icons do not font-scale, so inline icons use the true scale (`styleDefaults.iconSizeSmall`), not a token.
`styleDefaults.fontSize` is a text token only; never use it as an icon size.

## Android

Android 14+ scales fonts non-linearly when the device scale is above 1, so the linear compensation is approximate there
(large text comes out somewhat small when the device and the app are both above 100%). A device at 100% or below is
exact. iOS is exact. Mirroring the AOSP scaling tables is a follow-up.

## Deferred

Performer grid cards, Paper `TextInput`'s floating label, admin and moderation rows, and the Android table.
