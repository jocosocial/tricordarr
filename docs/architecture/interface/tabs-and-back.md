# Tabs and Back

Every place in the bottom bar and the drawer is a tab with its own history. The drawer's are hidden from the bar. Why is in
[Every Drawer Destination Is a Tab](../../decisions/drawer-destinations.md).

## Back

1. Inside a tab, Back goes to the previous screen.
2. At the first screen of a tab, Back goes through the tabs you visited since you were last on Today, and ends at Today.
3. Going to Today clears that trail.
4. Back from Today leaves the app. Nothing else does.

An open drawer, lightbox, sheet or menu closes first. On a phone, a drawer destination shows a Back arrow that does the
same as Android's Back.

## Pressing a tab

- Pressing another tab returns to wherever you left it.
- Pressing the current tab goes to its first screen. If you are already there, it scrolls to the top.
- On a phone, pressing a main tab also sends every drawer destination back to its first screen. A tablet keeps them.

## Links

A link opens a screen in the tab it belongs to, with that tab's first screen underneath, so Back always has somewhere to
go. A link inside the app opens shared content on top of the current screen instead.

## The rail

A tablet has a rail beside the content instead of the bottom bar and drawer. It holds every destination, with Help,
Settings, Notifications and Account fixed at the bottom.

- **Navigating never opens or closes it.** Whether it is open is saved on the device.
- **It is a neighbour of the content, not a layer over it.** Opening it makes the screen narrower.
- **Drag the rail itself to resize it.** The edge of the content belongs to the swipe that goes back.
- **It sits outside every screen**, so its menus open screens with `openPath`.

## Screens without tabs

Setup and Lighter cover the whole window, with no bar or rail. Anything new placed beside them in the root stack does too.

The setup flow also handles boarding from pre-registration and adding an account. See
[Accounts and Sessions](../app/accounts-and-sessions.md).
