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

On a tablet, `AppView` caps content to a centered, readable column. Banners and warnings stay full width. On a phone, and
inside a pane of a [split view](#split-view), it does nothing.

- A scroll view takes over the cap, so its scroll bar sits at the edge of the window. Its fixed siblings then lose the
  cap and must wrap themselves in `ContentColumnView`.
- Virtualized lists can't do that, so their scroll bar sits at the edge of the column.
- Nested columns don't add up. The inner one renders as a plain view.
- The schedule and LFG lists take the full content width on a tablet, with no cap and no gutter, and lay their cards out
  as a grid. See [The schedule grid](#the-schedule-grid). On a phone or any compact window they keep the single column.

## The schedule grid

On a medium or expanded window the schedule and LFG lists show compact cards, several to a row, under the start time
they share. A phone, or any compact window, shows the same single column list as before.

- **Rows are the list's items.** `buildGridRows` (`src/Libraries/ScheduleGridRows.ts`) groups neighbouring items with the
  same start time and cuts each group into rows of N. FlashList's `numColumns` is never used, because it drops
  separators and the time labels need to stay.
- **N comes from the width the list really has**, measured, so the Your day panel, the open rail and rotation all count:
  `floor((width - 120 + 10) / 270)`, never less than one.
- **A new column count rebuilds the rows and scrolls back to the row the first visible card is in now.** The list does
  not remount.
- **Items longer than four hours fold into one strip** at the top ("13 running all day") that opens to show them. A list
  of every day does not fold, because it would lose the day each one belongs to.
- **There is no swipe on a schedule card.** Every action is on its long press menu, which the compact card keeps.
- **Scroll to now** is offered through the same `listRef` the plain list takes, in terms of the original items.

### Your day

Beside the day chips, a tablet has a List / Your day switch. The choice is kept while the app is open, not saved to disk.
Your day is the Day Planner's own page (`DayPlannerPage`), so it has the same queries and the same cache as the Day
Planner, and following an event or joining an LFG shows up in it at once. `getScheduleViewLayout` decides the layout from
the measured space beside the rail: from 1000 it is a 340 wide panel beside the list, narrower it replaces the list. The
switch sits beside the chips from 1180, where the chips and all three labels fit, and on its own row under them when narrower. Your day has a + menu (private event, LFG) like the Day Planner's New button. The floating Day Planner button is a phone control: the switch replaces it at medium and expanded widths. Without an account there is no Your day.

### Rooms

The third choice of the switch. Rooms go down the left with their deck, hours across the top, and an event is a block as
wide as it is long. `buildRoomRows` (`src/Libraries/ScheduleRooms.ts`) groups events by room name, and an event goes in
the first lane of its room that is free when it starts, so overlapping events stack and the rest share a line. Positions
are minutes of real time from the start of the cruise day, so a 23 or 25 hour day needs no special case. The hours move
sideways with a pan gesture beside the native vertical scroll, as in the Day Planner, so one drag moves both and the room
names and hours stay in view. It opens near now on today, or near the first event on another day. Events longer than four
hours go in the same strip as the list.

## The Today screen

A phone stacks the Today cards. A tablet puts them side by side, so more of them are in view. `getTodayColumns` decides
from the space beside the closed rail and from which cards are showing. Opening the rail makes the columns narrower but
never moves a card to another column.

- **From 1000**, there are three: the day's information (date, announcements, theme), then warnings and general cards
  (welcome, role summaries, app update), then the planner. The planner is at most 360 wide, and never more than a third.
- **Narrower**, there are two columns, with the planner at the top of the second.
- **An empty column is never drawn.** From 1000, with no warnings or general cards, the day's information and the
  planner share the screen equally. The theme stays with the day's information.
- **The cards say the same as on a phone.** Only the planner differs: it shows five hours instead of three.

## Split view

A tablet draws Seamail and Forums as a list beside a detail when there are 840 dp beside the rail. The list pane is
about a third of the space beside the closed rail, kept to the width of a phone (375 to 430), and the detail pane is the
rest. Opening the rail narrows only the detail pane. What is in each pane, and what Back does, is in
[Tabs and Back](tabs-and-back.md#split-view).

- **Each pane lays out against its own width**, as a sheet does, through `FormFactorWidthProvider`. The list pane is a
  phone's width and shows a phone's rows and New button.
- **A pane has no content column.** It is already narrower than the window, so its content fills it edge to edge.
- **Banners are drawn once, across both panes.** The split view draws `AppBanners` below the two headers and the unsaved
  changes warning below the panes. `AppView` leaves room for them inside a pane instead of drawing its own.
- **The keyboard moves only the detail pane.** Only the chat screens have a keyboard-avoiding view, and the list pane has
  none.
- **Both panes' headers are the same height**, so the one global header height that `AppView` publishes is right for either.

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
