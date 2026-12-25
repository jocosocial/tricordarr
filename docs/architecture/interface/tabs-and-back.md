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

- **It opens over the content**, which dims and keeps its layout. Closed, it has its own space beside the content.
- **Going anywhere closes it**, and so does tapping the current destination, tapping the dimmed content, or Back. It
  always starts closed.
- **Tap the space between two sections to open or close it**, the same as the hamburger.
- **Drag the rail itself to open or close it.** The edge of the content belongs to the swipe that goes back.
- **It sits outside every screen**, so its menus open screens with `openPath`.

## Split view

A tablet with at least 840 dp beside the rail draws a tab as two panes: a list on the left and whatever is open on the
right. The space is measured beside the rail, not the whole window. A phone never splits.

**The tab still has one history.** Two panes are a way of drawing it. The leading run of list screens (`pane: 'list'` in
the route table) is the left pane, and everything after it is the right pane. Narrower, the same history is the ordinary
single stack, so links, Back and phones behave as before. Rotating changes only how much is drawn.

| What you do | The tab's history | Left pane | Right pane | One pane |
|---|---|---|---|---|
| Open the Seamail tab | Seamail | Seamail | Nothing selected | Seamail |
| Tap a chat, or another chat | Seamail > Chat | Seamail | The chat | The chat |
| Tap a category | Categories > Event Forums | Event Forums, with Back | Nothing selected | Event Forums |
| Tap a thread | Categories > Event Forums > Thread | Event Forums, with Back | The thread | The thread |
| Back in the left pane | Categories > Thread | Categories | The thread stays open | Not possible |
| The X in the right pane | Categories > Event Forums | Event Forums, with Back | Nothing selected | Not possible |
| Tap a category with a thread open | Categories > General | General, with Back | Nothing selected | Not possible |
| Open a link to a thread | Categories > Thread | Categories | The thread | The thread |
| Android Back with a thread open | Categories > Event Forums | Event Forums, with Back | Nothing selected | Event Forums |

- **A tap in the left pane replaces everything in the right pane.** It never stacks details, and a category closes the
  open thread. A tap in the right pane pushes onto the history as usual, so the chat's details open on top of the chat.
- **Back in the left pane keeps the open thread.** The stock header Back ignores a tap when its screen is not the focused
  route, and the left pane's screen no longer is. The left pane has its own Back, which removes that screen from the middle
  of the history.
- **The X in the right pane closes it**, back to the message that nothing is selected. It is where Back would be on the pane's
  first screen. A screen opened on top of that one has Back as usual.
- **Android's Back removes the last screen**, the thread first.
- **A link shows the first list screen on the left**, whichever category you were in.
- **A screen in the left pane is mounted but not focused** while something is open on the right. Anything that used
  `useIsFocused` to mean "the user is looking at this" has to say what it meant instead.
- **Crossing 840 remounts the screens**, because one stack view becomes two. A draft is stored, so it survives. A list
  keeps its scroll position by asking for `restoreScroll`, which remembers where the user last stopped scrolling. An open
  chat or thread is not restored: it opens where it normally opens.
- **Forum lists that are list screens** are the categories, a category, and the favourite, muted, owned, recent and unread
  thread lists. Search, post lists, lists of a user's threads and the create form are details, because they are an answer
  to something, not a place to browse from.
- **The lists of users** are the Directory, favorites, mutes and blocks. Mutes and blocks open from the Directory, so they
  have Back to it. A profile is a detail.
- **An empty list leaves only the title in the right pane**, since there is nothing to pick. The list's screen asks for it
  with `useEmptyListPane`.
- **What was typed in the Directory's search survives crossing 840**, as `restoreSearch`.
- **A row is highlighted** when the screen first in the right pane was opened from it. The row's screen asks for it with
  `useIsOpenDetail`.
- **One toast shows at a time.** Every pane draws its own snackbar, so the list pane's stays quiet while a detail is open.

**Schedule, LFG and Performers are mirrored.** Their leading run of screens is marked `pane: 'main'`, takes the wide part on the left,
and has the whole width until something is opened. An event, its forum, photos and overlapping events all open in the
narrow pane on the right, and so do a performer and the events they host. The table and rules above hold, except that the right pane goes away instead of saying that
nothing is selected.

The rules are pure functions in `src/Navigation/Split/PaneModel.ts`, tested against every row of the table above.

## Screens without tabs

Setup and Lighter cover the whole window, with no bar or rail. Anything new placed beside them in the root stack does too.

The setup flow also handles boarding from pre-registration and adding an account. See
[Accounts and Sessions](../app/accounts-and-sessions.md).
