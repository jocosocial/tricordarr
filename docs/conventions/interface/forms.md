# Forms

A form is a stack of `FormSection`s, whose fields are rows, with the submit button in a `FormView` below them. It looks
like every other grouped screen. See [Row Groups](row-groups.md).

- Make `GroupedFormView` the root of the form. It holds the sections, the `FormView` with the button, and fields that
  draw nothing, such as `DirtyDetectionField`.
- Put every field directly in a `FormSection`. Give a section a title when the form has more than one, or when the screen
  doesn't already say what it is.
- Render the form directly inside `<ScrollingContentView isStack={true}>`. Never nest `FormView` and `PaddedContentView`
  either way. Lint catches this within one file, and development builds warn about the rest.
- Never space a field yourself. A field pads its own row and takes no `style` prop, so don't wrap one in a `View` or use a
  negative margin.
- **Set `inline` on a text field for a short number**, such as a count. Its value goes on the right of its label. Anything
  longer keeps its label above it.
- **A multiline field grows to show all of its text.** `numberOfLines` is only its height while empty. Don't give one a
  fixed height or a scroll of its own.
- **Build a new field from `TextInputRow`, `ValueRow` or `FieldRow`**, so it gets the focus, error, disabled and large text
  looks of the others, and add it to the row types in `FormSection`. A field that isn't there is boxed in padding of its
  own.
- Only the `Switch` in a `BooleanField` can be tapped. Don't make the row touchable, because it would need padding of its
  own.
- An error shows inside its row and takes no space until there is one, so the rows below it move down when it appears.
  That is expected.

- **A field holds its error back** until the user has left it or tried to submit, so nothing complains while a value is
  being typed. Until then the label of an empty required field ends in "(required)". Only a wrong value the form opened
  with shows its error at once.
- **While a field is being edited, an error can go away but not appear.** It clears as soon as the value is right, and a
  new one waits until the field is left. `TextField` does both; a new text field gets them from `useFieldFeedback`.
- **Set `ignoreEmptyBlur` on the fields of a form the system fills in**, such as sign-in. Autofill can blur a field before
  its value arrives.
- **Default validation messages don't name the field.** They come from `ValidationMessages.ts`. Give a rule a message of
  its own when it can say something more useful.

## Unsaved changes

Every form has a `DirtyDetectionField`. While the values differ from the ones the form opened with, it shows the warning
banner and asks before the screen is left. A field that was entered and left unchanged is not a change.

- **Close the screen from a save before the form stops submitting.** A form never asks while it is submitting. With
  `mutate`, navigate in `onSuccess` and clear `isSubmitting` in `onSettled`. A screen that stays open after a save calls
  `resetForm({values})`.
- **Call `leaveWithoutAsking()` right before leaving for any other reason**, such as after deleting what the form edits.
- **Don't set a value from an effect as the form opens.** That counts as a change. Put it in the initial values.
- **Set `restore` on a form that opens beside its list.** Rotating a tablet mounts the form again, and it gets its changes
  back. Such a screen closes after a save only once it has rendered with `isSaved`.

A post composer (`ContentPostForm`) isn't made of rows and keeps its own layout.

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
