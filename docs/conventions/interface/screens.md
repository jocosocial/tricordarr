# Screens

Most screens have a three-dot menu in the header ([Menus](menus.md)), and every screen offers [Help](help.md). A "create"
action is a floating button.

## Checkpoints

A checkpoint replaces a screen's content when the user can't use it yet. Wrap the screen in the ones it needs, in this
order:

```tsx
<MaintenanceModeScreen>
  <LoggedInScreen>
    <PreRegistrationScreen helpScreen={...}>
      <DisabledFeatureScreen feature={...}>
        <ExampleScreenInner />
      </DisabledFeatureScreen>
    </PreRegistrationScreen>
  </LoggedInScreen>
</MaintenanceModeScreen>
```

- Leave out `LoggedInScreen` only if Swiftarr lets anyone read the data. Then hide every control that needs an account,
  such as a Favorites filter.
- A screen about the user's own things keeps `LoggedInScreen`, even when the rest of the feature is open.
- Add a new checkpoint to `CheckpointPreview`, so it shows up in Settings > Developers > Checkpoints.

## Titles

The navigation header's title is constant. It names the kind of screen, such as "Venue" or "Category", and never what the
user is looking at, because text from users or the server can be any length. This is the same on a phone, on a tablet and
in either pane of a split view.

- **`ListTitleView` says what is being viewed**, such as a thread's subject or a category's name. It is the first thing in
  the body, centered.
- **Use `align={'left'}` for a heading over one section of a list**, such as Personal Categories on the forum Categories screen.
- **Set the title once, in the navigator's `options`.** Don't set it from loaded data with `setOptions`.

A short title that shows the screen's state is fine, such as "Selected: 3".

## Scrolling content

`ScrollingContentView` needs to know whether a header sits above it. Pass `isStack={true}` if there is one, which is nearly
always, and put `padTop` on the first `PaddedContentView`. Only the few screens without a header, such as the welcome
screen, pass `false`.

## The keyboard

A scrolling form needs nothing, because `ScrollingContentView` handles the keyboard.

A screen with something pinned below its content, such as a composer, wraps both in a `KeyboardAvoidingView`:

```tsx
<AppView>
  <KeyboardAvoidingView style={commonStyles.flex} behavior={'padding'} automaticOffset>
    <ScrollingContentView isStack={true}>...</ScrollingContentView>
    <ContentPostForm ... />
  </KeyboardAvoidingView>
</AppView>
```

- Always pass `automaticOffset`. Working out the offset by hand came out wrong on iPads.
- Don't use `KeyboardStickyView` or `useKeyboardChatComposerInset`. They assume the composer sits at the very bottom of
  the screen. Ours sits above the tab bar, so it ends up behind the keyboard.
- Leave the tab bar in place while the keyboard is open. Paper's default hides it, which resizes the screen a second time
  and makes it flicker.

Test keyboard changes with the keyboard open on a device. These problems don't show up when reading code.

## Icons and color

Icons come from [Material Design Icons](https://pictogrammers.com/library/mdi/). Check new color pairs with a
[contrast checker](https://webaim.org/resources/contrastchecker/).
