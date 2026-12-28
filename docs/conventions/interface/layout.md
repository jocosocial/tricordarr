# Layout

The same screen has to work on a phone, a tablet and half of a split screen.
[Layout](../../architecture/interface/layout.md) in Architecture explains how the app adapts.

- **Ask for the form factor, never the device or window size.** Use `useFormFactor()` or `useStyles().layout`. Phones are
  always `compact`.
- **Let the shell decide what goes where.** Read `useShellLayout()` instead of comparing widths.
- **Never give a screen its own column widths or cutoffs.** Pick a [preset](#presets).
- **Never hardcode a `maxWidth`.** `AppView` already centers content in a readable column. Pass `contentWidth='wide'` for
  lists of cards, or `'full'` to opt out. Smaller pieces use a shared style such as `commonStyles.messageBubble`.
- **Wrap anything pinned beside a `ScrollingContentView` in `ContentColumnView`**, such as a composer. The scroll view
  takes over the column, so its siblings would otherwise stretch.
- **A chat or a list of forum posts uses `contentWidth='full'`**, composer included. Bubbles and post photos keep
  their own caps.
- **Grids** work out their columns from `layout.gridMinItemWidth`, or `CARD_GRID_MIN_ITEM_WIDTH` for cards of text
  such as the daily themes, and take their scroll props from `useGridScrollAnchor()`. That keeps the user's place when
  the number of columns changes. A short grid drawn in a plain scroll view doesn't remount, so it needs no anchor. Use
  `getGridColumnCount()` with 16 between cells and at the edges. A grid that takes the whole window (performers, the
  photo stream, the daily themes) uses `contentWidth='full'`, so a drag anywhere scrolls it.
- **A grid that a side pane opens beside** is drawn by `GridSwapView`, so its columns change without a jump or a blank.
- **Opening a pane never resizes or shifts a grid's cards.** Pick one card width that suits the grid with the pane and
  without it. The left edge stays put, cards that no longer fit wrap to new rows, and spare width is left at the right.
  Never stretch or center the columns to use it up. A control above the grid, such as a switch, may center itself again.
- **A band that spans the content area** (a section title above a capped column) goes in the `fullWidthHeader` prop of
  `ScrollingContentView`, not inside the column.
- **Sheets and menus** wrap their content in `FormFactorWidthProvider` with their measured width, so the content fits the
  sheet and not the window.

## Presets

`src/Libraries/Layout/LayoutPresets.ts` holds the widths and proportions that tablet layouts share. If none fits, change
or add a preset there, so that similar screens keep looking alike.

| The screen | Use |
|---|---|
| Is a list, and its rows open something | `pane: 'list'` in the route table |
| Needs the room itself, and what it opens is secondary | `pane: 'main'` in the route table |
| Is about one thing, and has details | `ColumnsView` with `sidebar` |
| Shows several things of the same kind | `ColumnsView` with `equal` |

Ask `usePageSpace()` whether a page has room for columns. It measures the page and not the window, so it is right in a
pane too. When it says `single`, stack the pieces in the order that suits a phone.

Columns that each scroll on their own, such as two lists, pass `fill` to `ColumnsView` instead of measuring the page's
height. The row then takes the height it is given, and each column's content uses `flex: 1`.
