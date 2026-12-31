# Row Groups

Settings, Help and detail screens show their rows in `RowGroup`: a heading above a rounded box with a 1-point outline, a
divider between rows and none after the last. It looks the same on phones and tablets. Ordinary lists keep
`ListSection`, which is shared by too many screens to change. A screen whose rows are the content itself, such as the
forum categories, is an ordinary list: it keeps its title bands and full-width dividers.

- **The heading is optional.** Leave `title` out for a group that needs none, such as the first group of a detail screen.
- **Anything can be a row**, including rows inside fragments, arrays and conditionals. A row that renders nothing leaves
  no divider behind.
- **Don't render an empty group.** A group with no rows still draws its box, so check before you render it.
- **A bare group needs no wrapper.** Don't put a `RowGroup` inside `PaddedContentView` or `FormView`.

## Rows that know they are in a group

These lay themselves out differently inside a group and keep their form look inside a `FormView`:

| Row | In a group |
|---|---|
| `NavigationListItem` | Ends in a chevron. `icon` puts an icon at the start, as in the Help manual. In a list pane it is highlighted while what it opens is beside it, and under `ListPaneTitlesContext` it shows only its title. |
| `DataFieldListItem` | Label above the value. `inline` puts a short value on the right of its label and drops it below at large text sizes. `chevron` marks a row that opens a screen. |
| `SwitchRow` | Label and help text on the left, the switch on the right. |
| `PickerField` | Label and help text on the left, the current value on the right. At large text sizes the value drops below. |
| `SliderRow` | A padded row. |

Use `inline` for short values (a version, a count). Long values such as IDs, URLs and tokens stay underneath their label.
Only mark a row with `chevron` when tapping it opens a screen. A row of tappable chips doesn't get one.

Anything else, such as a text field, a button or a paragraph, goes in a `FormView`, which is then one padded row of the
group.

## Settings pages and search

The Settings menu and its search are both built from `src/Libraries/Settings/SettingsCatalog.ts`.

- **Add a new page or row to the catalog**, with the label and help text the page shows. A unit test fails until they
  agree. Add `keywords` for words people would type that aren't on the page.
- **Wrap any other control in `SettingAnchor`** so that search can scroll to it and outline its row. The switch,
  slider and picker rows already have one, named by their `testID`.
- **Point out a setting with `requestSettingHighlight`**, whatever opened the page. Don't give a page scrolling or a
  highlight of its own.
- **Mark what isn't always there**, such as a row for developers or for one platform, so search doesn't offer it.

## FormSection

`FormSection` is a `RowGroup` for forms. Its switches, sliders, pickers and data or navigation rows become rows of the
group. Any other child goes in a `FormView` row, so a section that mixes fields and switches keeps its spacing. Use
`RowGroup` directly when a row needs a wrapper of its own.

Check changes in Settings > Developers > Form Gallery and at the largest text size, in dark mode.
