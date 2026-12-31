# Tabs and Back

Every place in the bottom bar and the drawer is a tab with its own history. The drawer's are hidden from the bar. Why is
in [Every Drawer Destination Is a Tab](../../decisions/drawer-destinations.md). Your profile is one of them too, though
the account menu opens it rather than the drawer.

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

A tablet has a rail beside the content instead of the bottom bar and drawer. It holds every drawer destination, with
Help, Settings, Notifications and Account fixed at the bottom.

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
- **Board games and puzzle hunts** are list screens too. Search and the Game Guide replace the games list with Back to it,
  and keep their results while a game is open beside them. A hunt replaces the hunts with Back, and its puzzles open
  beside it. A game, its expansions, a puzzle and the forms that create or edit a hunt are details.
- **The dining venues are a list screen.** In the list pane they show every venue's menus under its name, so a menu
  opens beside them in one tap. In one pane a venue opens its menus as before. A venue opened from a link is a detail,
  and so is a menu.
- **The Server Admin menu is a list screen**, and most admin pages are details. A page opened from another one pushes over
  it in the right pane with Back. The Shadow Event Feedback menu and its Feedback Responses are list screens too, so each
  takes the left pane with Back and a report opens beside the responses. The menu has to be one, because a list screen
  opened from a detail is itself a detail. Daily Themes is a destination of
  its own, so its row switches tabs. TwitarrTeam Seamail is the Seamail list, a list screen, so it takes the left pane with
  Back to the menu.
- **The host's list of events for feedback is a list screen**, and the form opens beside it. Submitting the form closes it.
- **The Quartermastarr board is a list screen**, with its Have/Need buttons, search and New Item. An item is a detail, and
  its Edit form pushes over it. The New Item form opens in the right pane and closes it when posted.
- **Settings and the Help manual are list screens.** A settings page or a help topic picked from them is a detail, and
  a page it opens, such as View Logs from Logging, pushes over it with Back. Their rows show only their titles in the
  left pane, and their descriptions again in one pane (`ListPaneTitlesContext`). A page that only the Settings tab has,
  such as Account Management, shows the Settings list beside it when opened from elsewhere. A page every stack has, such
  as Push Notifications, opens in place, so Back returns to where the user was.
- **A help topic opened from another screen opens in place**, in the tab the user is in, so Back returns there. Help
  topics are `shared` screens, which every stack registers and pushes onto itself. Only a topic picked in the manual is
  pushed onto the Help tab's own stack, so only that one shows beside the manual.
- **The Moderator home is a list screen**, and so are the reports, the Moderator Log and the Micro Karaoke songs, which
  replace it with Back. Open and Closed reports are one screen with a switch at the top, whose choice is the route's
  `closed` param, so the old links still open the right one. A reported piece of content, a logged action or a song opens
  in the right pane, and the Moderator Guide does too. Seamail to @moderator is the Seamail list, so it takes the left
  pane with Back, as TwitarrTeam Seamail does from Server Admin.
- **A moderate screen opened from another screen opens in place**, as a help topic does. The moderate screens are
  `shared`, so Moderate on a forum post pushes over the thread in the Forums tab, and Back returns to it. Only one opened
  from the queue in the Moderator tab shows beside the queue.
- **An empty list leaves only the title in the right pane**, since there is nothing to pick. The list's screen asks for it
  with `useEmptyListPane`.
- **What was typed in the Directory's search survives crossing 840**, as `restoreSearch`.
- **A row is highlighted** when the screen first in the right pane was opened from it. The row's screen asks for it with
  `useIsOpenDetail`. A `NavigationListItem` with a `navPath` does it on its own, by the screen and path params its path
  opens (`useIsOpenPath`).
- **One toast shows at a time.** Every pane draws its own snackbar, so the list pane's stays quiet while a detail is open.

**Schedule, LFG and Performers are mirrored.** Their leading run of screens is marked `pane: 'main'`, takes the wide part on the left,
and has the whole width until something is opened. An event, its forum, photos and overlapping events all open in the
narrow pane on the right, and so do a performer and the events they host. The table and rules above hold, except that the right pane goes away instead of saying that
nothing is selected.

- **Search Events and Events by Location are main screens**, so they take the wide part with Back, and an event picked
  from them opens beside them.
- **A main screen opened from the side pane opens in the main pane**, after the screens already there, and the side pane
  keeps what it shows. So "Events in this room" on an open event shows the room's events beside that event, and Back in
  the main pane returns to the day with the event still open. In a stack with a narrow list, a main screen is a detail
  like any other.

The rules are pure functions in `src/Navigation/Split/PaneModel.ts`, tested against every row of the table above.

## Screens without tabs

Setup, Lighter and a phone call cover the whole window, with no bar or rail. Anything new placed beside them in the root
stack does too.

**A call covers the window on phones and tablets alike.** Placing a call, an incoming call and the call itself are root
screens, so the tabs beneath keep exactly where the user was and ending or declining pops back to it. The call content
stays in the readable column in the middle.

- **Back leaves the call screen without hanging up.** The floating call bar returns to it.
- **Its Help opens over the call**, and Back returns to the call. The KrakenTalk help is registered in the root stack
  for this.
- **Anything else opened while a call screen is up closes it** and opens in its tab, the same as a tapped notification.
  The call keeps going behind the call bar. The root stack has none of the content screens, and a tab switched beneath
  it would happen out of sight, so `openPath` never pushes onto it or switches tabs under it. Going to the tabs pops
  what covers them, so there is never a second set of tabs on top of a call.
- **The call screen below is reused.** Returning to the call from its Help pops back to it instead of stacking another.
- **An app opened by an incoming call** has nothing beneath it, so ending the call shows the tabs.
On a tablet, setup draws its own frame around its steps instead. See [Setup](layout.md#setup) in Layout.

The setup flow also handles boarding from pre-registration and adding an account. See
[Accounts and Sessions](../app/accounts-and-sessions.md).
