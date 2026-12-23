# Layout

The same screen has to work on a phone, a tablet and half of a split screen.
[Layout](../../architecture/interface/layout.md) in Architecture explains how the app adapts.

- **Ask for the form factor, never the device or window size.** Use `useFormFactor()` or `useStyles().layout`. Phones are
  always `compact`.
- **Let the shell decide what goes where.** Read `useShellLayout()` instead of comparing widths.
- **Never hardcode a `maxWidth`.** `AppView` already centers content in a readable column. Pass `contentWidth='wide'` for
  lists of cards, or `'full'` to opt out. Smaller pieces use a shared style such as `commonStyles.messageBubble`.
- **Wrap anything pinned beside a `ScrollingContentView` in `ContentColumnView`**, such as a composer. The scroll view
  takes over the column, so its siblings would otherwise stretch.
- **Grids** work out their columns from `layout.gridMinItemWidth` and take their scroll props from
  `useGridScrollAnchor()`. That keeps the user's place when the number of columns changes. Use `getGridColumnCount()`
  with 16 between cells and at the edges. A grid that takes the whole window (performers, the photo stream) uses
  `contentWidth='full'`, so a drag anywhere scrolls it.
- **A band that spans the content area** (a section title above a capped column) goes in the `fullWidthHeader` prop of
  `ScrollingContentView`, not inside the column.
- **Sheets and menus** wrap their content in `FormFactorWidthProvider` with their measured width, so the content fits the
  sheet and not the window.
