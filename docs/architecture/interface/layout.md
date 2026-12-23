# Layout

How screens adapt from a phone to a tablet. The rules for writing a screen are in
[Layout](../../conventions/interface/layout.md) in Conventions.

## Width classes

Layout follows a width class: compact, medium or expanded. It is measured from the app's **window**, not the device, so
Split View and rotation need no special handling.

A window under 720dp is compact, so a 7 inch tablet in portrait and a half-screen iPad get the phone layout: the bottom
bar and no rail. Medium is 720 to 839dp and expanded starts at 840dp. A bottom sheet or menu is classified by its own
width with a cutoff of 600dp instead (see below), so a container can be medium inside a compact window.

Anything that isn't a tablet is always compact. An unfolded foldable counts as a tablet, so this can change while the
app is running. See [Tablet Navigation](../../decisions/tablet-navigation.md).

A height change, such as the keyboard opening, never changes the class.

## The content column

On a tablet, `AppView` caps content to a centered, readable column. Banners and warnings stay full width. On a phone it
does nothing.

- A scroll view takes over the cap, so its scroll bar sits at the edge of the window. Its fixed siblings then lose the
  cap and must wrap themselves in `ContentColumnView`.
- Virtualized lists can't do that, so their scroll bar sits at the edge of the column.
- Nested columns don't add up. The inner one renders as a plain view.
- Schedule and LFG lists stay in one column on purpose. FlashList drops separators when a list has several columns, and
  those lists need their time dividers.

## Sheets and menus

A bottom sheet or menu is narrower than the window, so it supplies its own measured width and its content adapts to
that. It is classified with the 600dp cutoff, not the window's 720dp. The navigation chrome always follows the window.

## Navigation chrome

A phone has the bottom bar and a modal drawer. A tablet at medium or expanded width has the docked rail instead, which
sits beside the content and never covers it. How the rail behaves is in [Tabs and Back](tabs-and-back.md).

The width class doesn't account for the rail. It can't, because the class decides whether there is a rail. An expanded
rail can therefore leave a screen narrower than its class suggests. Anything that computes pixels uses
`useAvailableWidth`, which does account for it.

Android reserves the left edge of the screen for its Back gesture, and the rail sits right there. The app reclaims a band
in the middle of the rail so it can be dragged. Android limits how tall that band can be, so a swipe elsewhere on that
edge still goes Back.

## The bottom inset

| Where | What clears the home indicator |
|---|---|
| Above the bottom bar | The bar |
| A phone screen outside the tabs | `AppView`, with padding |
| Beside the rail | The content itself, which scrolls underneath |

In the last case, anything pinned to the bottom of the screen has to clear the inset itself. The shared scroll views,
lists, composer and floating buttons already do.
