# Form Layout: Recommendation

Status: implemented on `cohoe/CS-Refinement` (all four migration steps). See "As implemented" at the end for what
shipped and where it differs from the text below. The body is the original proposal, left as written. It was based on
the branch at `baf3b685`; its spacing figures were derived from reading the code, not measured on a device.

## Recommendation

Give form spacing exactly one owner. `FormView` owns all of it: the inset on all four sides and the gap
between items, each `styleDefaults.marginSize / 2`. Fields own no outer spacing and accept no style
prop. Screens do not pad forms.

This only works if nothing in a form needs to reach the screen edge. Today one thing does: the
`BooleanField` ripple. Making the switch the only touch target (as you proposed) removes that
requirement, and that is what lets the horizontal inset move into `FormView`. The two changes are one
decision, not two.

The result is one rule that agents and humans can check by reading a single file:

> Everything in a form column is a direct child of a `FormView`. A `FormView` is never inside a
> `PaddedContentView`. Nothing else adds spacing.

## Why the current structure keeps breaking

`FormView` (added on this branch) fixed the gap between fields. It did not settle who owns the other
two axes, so each has several owners today:

| Axis | Current owners |
| --- | --- |
| Horizontal inset | The screen's `PaddedContentView`; or the form itself (`SeamailCreateForm`, `ForumCreateForm`); or each field through `style={commonStyles.paddingHorizontalSmall}` (51 call sites on settings screens); or a negative margin (`UserCreateForm` consent row) |
| Top and bottom edge | `FormView` padding, plus `PaddedContentView` `padTop`/`padBottom`, plus the `ScrollingContentView` margin when `isStack` is not `true` |
| Gap between fields | `FormView` (one owner, works) |

Because padding does not collapse, the owners add up. The space above the first field today:

| Screen | Above first field | Why |
| --- | --- | --- |
| `CommunitySupportReportCreateScreen` | 20 | `PaddedContentView padTop` 10 + `FormView` 10 |
| `SeamailCreateScreen` | 30 | `ScrollingContentView` default margin 20 + `FormView` 10 |
| `EventSettingsScreen`, under a subheader | 10 | `FormView` 10 |
| `EventSettingsScreen`, the slider | 20 | gap 10 + a one-off `paddingTopSmall` on the field |
| `TimeSettingsScreen`, `ChatSettingsScreen` | 20 | a `PaddedContentView padTop` nested inside the `FormView` |

The `BooleanField` ripple is the same problem on the horizontal axis. The ripple is as wide as the
field, and the field is as wide as whatever its host left it:

- On settings screens the host uses `padSides={false}` and every field re-adds the inset with a
  `style` prop, so the ripple is full width. Forget the prop on one field and its text touches the edge.
- In `CommunitySupportReportForm` the host screen wraps the form in a `PaddedContentView`, so the
  ripple stops 10 short of each edge.

Whether a field looks right depends on a wrapper in a different file. That is the footgun, and no
field-level fix removes it while the ripple has to bleed.

## The pattern

### Layers

| Layer | Examples | Owns | Must not |
| --- | --- | --- | --- |
| Screen | `ScrollingContentView isStack={true}` | Scrolling, keyboard, refresh | Pad a form |
| Container | `FormView`, `FormSection` | Inset on four sides, gap between items | — |
| Field | `TextField`, `BooleanField`, `PickerField`, `PersonField`, `UserChipsField` | Formik binding, label, helper and error text, spacing *inside* itself | Have outer margin or padding, or take a `style`/`viewStyle` prop |
| Input primitive | `MentionTextField`, Paper `TextInput`, `Switch`, `Slider` | The bare control; takes `style` from the field or composer that wraps it | Be placed directly in a `FormView` |

### `FormView`

One change from today: add the horizontal inset.

```tsx
form: {
  ...commonStyles.gapSmall,
  ...commonStyles.paddingSmall, // all four sides, was paddingVerticalSmall
},
```

`FormView` is a layout component, not a Formik component. Anything that belongs in the column goes in
it as a direct child and gets the same gap: fields, a `SegmentedButtons` with its caption, intro text,
the submit button. A child that renders `null` (`DirtyDetectionField`, a conditional field) takes no
gap, so conditionals need no special handling.

### `FormSection` (new)

A titled group for settings-style screens: the full-width `ListSubheader`, then a `FormView`. It
replaces the hand-assembled `ListSection` + `ListSubheader` + `FormView` + per-field padding.

```tsx
<FormSection title={'General'}>
  <BooleanField name={'compactThemeEvents'} ... />
  <BooleanField name={'expandTimelinesByDefault'} ... />
</FormSection>
```

The header is full width because it sits outside the padded body, not because anything bleeds.

### What screens look like

Data-entry form. The form component's root is `FormView`; the host does not wrap it:

```tsx
<ScrollingContentView isStack={true}>
  <CommunitySupportReportForm initialValues={initialValues} onSubmit={onSubmit} />
</ScrollingContentView>
```

Settings screen. `EventSettingsScreen` becomes a flat stack of sections, and the segmented buttons
that currently sit in their own `PaddedContentView` between two `Formik` blocks move into the section
they belong to:

```tsx
<ScrollingContentView isStack={true}>
  <FormSection title={'General'}>...</FormSection>
  <FormSection title={'Timezone Labels'}>
    <SegmentedButtons ... />
    <Text variant={'bodySmall'}>Abbreviations like MST can mean different regions. ...</Text>
  </FormSection>
  <FormSection title={'LFG Integration'}>...</FormSection>
</ScrollingContentView>
```

Form above a fixed composer (`SeamailCreateScreen`, `ForumThreadCreateScreen`). The form is a
`FormView` inside the `ScrollingContentView`; `ContentPostForm` stays a sibling below it, as the
keyboard-avoidance rule already requires. `SeamailCreateForm` and `ForumCreateForm` drop their own
`PaddedContentView`.

Resulting spacing in every case: 10 above the first item, 10 between items, 10 below the last, 10 at
the sides, and a subheader directly follows the previous section's 10.

### Composers are not form columns

`ContentPostForm` is a toolbar-shaped composer: a row of insert button, input, and submit button, with
suggestions and the emoji picker above. It keeps its own internal layout and is outside this pattern.
`MentionTextField` is an input primitive used inside it and inside `PersonField`, which is why it keeps
its `style` prop. Its name suggests a field; renaming it to `MentionTextInput` would make the layer
obvious, but that is optional.

`PersonField` is the model for a field with attached UI: the suggestions render inside the field's own
root view, so the field is still one child of `FormView` and the suggestions cannot disturb the gap.

## `BooleanField`: the switch is the control

Remove the `TouchableRipple`. The root becomes a plain `View`; only the `Switch` is interactive.

```tsx
<View>
  <View style={styles.row}>
    <Text style={styles.label}>{label}</Text>
    <Switch
      testID={testID}
      accessibilityLabel={label}
      value={value}
      onValueChange={onValueChange}
      disabled={disabled}
    />
  </View>
  {helperText && <HelperText type={'info'}>{helperText}</HelperText>}
</View>
```

Consequences to accept:

- Tapping the label or helper text no longer toggles. This matches iOS settings and, as you noted,
  suits tablet and web widths where a full-row target is a very long strip. It differs from Android's
  whole-row convention.
- `testID` moves from the row to the `Switch`, and the `Switch` needs `accessibilityLabel` because the
  label is no longer inside the pressable. I found no unit tests that reference `BooleanField`; any
  device-level flows that tap a `-switch` ID were not checked.
- The `style` prop is deleted, which makes TypeScript flag all 51 call sites that pass padding.
- The `UserCreateForm` consent row is the same pattern (a ripple bled out with a negative margin) and
  should get the same treatment so that no negative margins remain in forms.

### Related: stop mounting Formik for settings toggles

53 of the 62 `BooleanField` usages pass both `value` and `onPress`, bypassing Formik entirely, and 14
files mount `<Formik initialValues={{}} onSubmit={() => {}}>` only so `useField` does not throw. Split
the component:

- `SwitchRow` (name open): presentational, takes `value` and `onValueChange`. Settings screens use it
  directly, with no `Formik` wrapper.
- `BooleanField`: a few lines that bind `SwitchRow` to `useField(name)`.

`SliderField` has the same shape. This is not required for the spacing fix and can land separately.

## Rules for `AGENTS.md`

Replacement for the current "Form Layout" section:

```md
## Form Layout

- `FormView` (`src/Components/Forms/FormView.tsx`) is the only owner of form spacing: inset on all
  four sides and the gap between items. Everything in a form column is its direct child.
- NEVER put a `FormView` inside a `PaddedContentView`, or a `PaddedContentView` inside a `FormView`.
- Fields (`src/Components/Forms/Fields`) have no outer margin or padding and take no `style` or
  `viewStyle` prop. Never wrap a field in a `View` to space it. Never use a negative margin.
- Titled groups (settings screens) use `FormSection`. Do not hand-assemble `ListSubheader` + `FormView`.
- A form component's root element is `FormView`. Its host screen renders it directly inside
  `ScrollingContentView isStack={true}`.
- Only the `Switch` in a `BooleanField` is tappable. Do not wrap a field row in a touchable.
- `ContentPostForm` is a composer, not a form column, and is exempt.
- See `docs/Code Notes.md`, "Form field layout"
```

## Enforcement

Documentation alone has not held, so each rule should fail mechanically where it can:

1. **Types.** Removing `style`/`viewStyle` from field props makes per-field spacing a compile error.
   This is the strongest guard and costs nothing.
2. **Dev-time warning.** `PaddedContentView` and `FormView` each publish a context flag; `FormView`
   logs a warning in `__DEV__` when it renders inside a `PaddedContentView`, and the reverse. The
   nesting usually spans two files (screen and form component), which a lint rule cannot see.
3. **Form gallery.** A screen under Settings > Developers that renders every field once in a
   `FormView` and once in a `FormSection`. It gives a single place to check spacing after a change
   and a reference for future visual work.

## Migration

Steps 1 and 2 must land together: once `FormView` adds the side inset, any host that still pads would
double it.

1. `FormView` takes `paddingSmall`. Add `FormSection`. Rewrite `BooleanField` without the ripple and
   delete the `style` prop from `BooleanField` and `SliderField`.
2. Fix what the compiler and a search for `<FormView` turn up: remove the per-field padding (51 call
   sites), remove the `PaddedContentView` around or inside forms (21 files contain both), convert
   settings sections to `FormSection`, and pass `isStack={true}` on the affected screens.
3. Split out `SwitchRow` and remove the placeholder `Formik` wrappers (14 files).
4. Add the dev-time warning and the gallery screen; update `AGENTS.md` and `docs/Code Notes.md`.

## Not covered

- Visual tuning (whether 10 is the right gap, helper text alignment under labels, section dividers).
  With one owner, each of these becomes a change to `FormView` or one field.
- Forms hosted in modals or sheets were not audited. If such a host pads its content, the preferred
  fix is for the host to stop padding, not for `FormView` to grow a prop that turns its inset off.
- Fields that sit side by side. If needed, add a `FormRow` (flex row with the same gap) rather than
  ad hoc row views.
- Internal offsets inside fields, such as the 14 horizontal margin in `PickerField` and the date and
  time pickers that aligns their label with Paper's outlined inputs. These are inside the field and
  do not affect form spacing.

## As implemented

All four migration steps landed, checked with `npm run typecheck`, `npm run lint` and `npm test` (only the 6 known
timezone failures remain), plus visual spot checks on the iOS simulator and the Android emulator. Deviations and
additions:

- **Rules location.** The "Form Layout" rules went into `CLAUDE.md` (this repo's agent file), not `AGENTS.md`, and
  `docs/Code Notes.md` "Form field layout" was rewritten to match.
- **Step 3 names.** `SwitchRow` (`value`, `onValueChange`) and `SliderRow` are the presentational components;
  `BooleanField` and `SliderField` are thin Formik bindings over them. Settings screens use the `*Row` components with
  no `Formik`. `ForumSettingsScreen` keeps one placeholder `Formik` only because it also holds `PickerField`s, which
  still need Formik context.
- **Enforcement.** The dev-time warning is `FormLayoutContext` (`src/Context/Contexts/FormLayoutContext.ts`), published
  by `FormView` and `PaddedContentView`. The gallery is Settings > Developers > Form Gallery
  (`FormGalleryScreen`).
- **Consent row.** `UserCreateForm`'s consent row lost its ripple and negative margin; only the checkbox toggles
  (`registerConduct-checkbox` is now on the checkbox).
- **Hosts.** Forms render directly in `ScrollingContentView isStack={true}`. Screens with text above a form keep the
  text in its own `PaddedContentView` (first one `padTop`), and the form follows as a sibling. This includes the Account
  screens, `ScheduleImportScreen` (its `HelpTopicView` takes a small top padding), and `UserPrivateNoteScreen` (the
  Delete button sits in its own padded block under the form). `BoardgameRecommendScreen` needed no change: its form is
  already the list header.
- **Fields that were not clean.** `UserChipsField` still owned outer spacing: its search bar carried a baked-in outer
  margin (`SearchBarBase` margins), the field had a `flex` root and a bottom margin, and an empty chip container
  added padding even with no chips. `SearchBarBase` and the user search bars gained a `flush` prop that drops the
  margin, `UserChipsField` passes it, and the chip container renders only when there are chips.

Known follow-ups, not done:

- Done: Paper's `HelperText` pads 12 horizontally. `SwitchRow` and `SliderRow` zero it so helper text is flush with the
  label. Fields under Paper's outlined inputs (`TextField`, `PickerField`, `PersonField`, date and time pickers) keep
  the default so helper text lines up with the input text.
- Done: `DataFieldListItem` in Socket settings now goes through `FormSection`'s `leading` slot, full width between the
  subheader and the form body, so it no longer gets the form inset.
- Done: modals and sheets audited. No form fields live in a Dialog, Modal, Portal or bottom sheet, so there is nothing to fix.
