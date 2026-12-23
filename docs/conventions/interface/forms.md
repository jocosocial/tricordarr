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

A post composer (`ContentPostForm`) isn't a form column and keeps its own layout.

Check changes in Settings > Developers > Form Gallery.

What a submit handler has to do on a slow network is in
[Cache and State](../data/cache-and-state.md#mutation-in-flight-state-double-submit-prevention).
