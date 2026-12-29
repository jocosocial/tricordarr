# Forms

`FormView` owns all the spacing in a form: the inset on every side and the gap between items.

- Make `FormView` the root of the form, and put every field, label and button directly inside it.
- Render the form directly inside `<ScrollingContentView isStack={true}>`. Never nest `FormView` and `PaddedContentView`
  either way. Lint catches this within one file, and development builds warn about the rest.
- Never space a field yourself. Fields have no outer margin and take no `style` prop, so don't wrap one in a `View` or use
  a negative margin.
- Use `FormSection` for groups with a title, as on settings screens. See [Row Groups](row-groups.md).
- Only the `Switch` in a `BooleanField` can be tapped. Don't make the row touchable, because it would need padding of its
  own.
- An error line takes no space until there is an error, so the fields below it move down when one appears. That is
  expected.

- **A form whose text is easy to lose** has an `UnsavedChangesGuardField` beside its `DirtyDetectionField`. Leaving asks
  before the changes are discarded, and rotating a tablet keeps them. A form that opens beside its list needs it, because
  a tap on another row closes the form. Close the screen after a save only once it has rendered with `isSaved`.

A post composer (`ContentPostForm`) isn't a form column and keeps its own layout.

## Cmd+Return

On an iPad or iPhone with a hardware keyboard, Cmd+Return finishes the focused field. Android doesn't do this.

- **By default it only commits the value**, by dismissing the field. A form with several fields needs nothing.
- **Set `keyboardSubmit` on the submit button** when submitting is the obvious meaning of the key, such as a form with one
  field, a post composer or signing in. When in doubt, leave it off.
- **Leave it off a send that can't be taken back**, such as a report, even when the form has one field.
- **An input that saves or searches without a form** spreads `useKeyboardSubmit(action)` on itself.

Check changes in Settings > Developers > Form Gallery.

What a submit handler has to do on a slow network is in
[Cache and State](../data/cache-and-state.md#mutation-in-flight-state-double-submit-prevention).
