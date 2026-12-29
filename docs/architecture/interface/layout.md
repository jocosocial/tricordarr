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

The FAQ and the Code of Conduct use a wider `document` column, about as wide as the pane beside a list, so they get more
room than text in the reading column without lines that span a whole landscape tablet.

- A scroll view takes over the cap, so its scroll bar sits at the edge of the window. Its fixed siblings then lose the
  cap and must wrap themselves in `ContentColumnView`.
- Virtualized lists can't do that, so their scroll bar sits at the edge of the column.
- Nested columns don't add up. The inner one renders as a plain view.
- The schedule and LFG lists take the full content width on a tablet, with no cap and no gutter, and lay their cards out
  as a grid, and so do Events by Location and Search Events. See [The schedule grid](#the-schedule-grid). On a phone or
  any compact window they keep the single column.
- Chats, forum threads and the other lists of forum posts take the full content width too, title, posts and composer
  alike, so they look the same full screen as in a pane. A chat bubble is capped by `commonStyles.messageBubble`, so
  the user's own messages sit at the right edge and everyone else's at the left. Forum posts stretch, and the photos in
  a post keep the `commonStyles.postImage` cap. `ContentPostForm` doesn't cap itself for that reason. A composer
  beside a form, as on the new Seamail and new thread screens, is put in a `ContentColumnView` by its screen.

## The schedule grid

On a medium or expanded window the schedule and LFG lists show the same cards as a phone, several to a row, under the
start time they share. Events by Location and Search Events show the same grid, and open an event in the side pane as the
schedule does. A phone, or any compact window, shows the same single column list as before.

- **Rows are the list's items.** `buildGridRows` (`src/Libraries/ScheduleGridRows.ts`) groups neighbouring items with the
  same start time and cuts each group into rows of N. FlashList's `numColumns` is never used, because it drops
  separators and the time labels need to stay.
- **N comes from the width the list really has**, so an open [side pane](#the-side-pane) and rotation both
  count. It is never less than one.
- **A card's width doesn't depend on whether the side pane is open.** The cards fill the space beside the pane, so with
  nothing open there can be an empty strip at the right. Filling the full width instead would leave room for only one
  card beside the pane on most tablets. Where only one fits anyway, they do fill the full width (`getGridCardWidth`).
- **A new column count never shows as a jump or a blank.** `GridSwapView` sees to it, for the performer grid too. The new arrangement is laid out unseen beside the old one, with
  the open card (or the first visible one) exactly where it was, and replaces it in one frame.
- **A list that spans the cruise is divided by day**, such as all days of a room, search results or the LFGs. The day is
  a band across the cards, not a column beside them. An item's day is the one the day picker files it under: the ship's
  date at its start, in the zone in force then, with the hours before the server's day boundary counted as the night
  before (`getScheduleListDay` in `src/Libraries/Schedule.ts`). The phone's single column list puts its day dividers in
  the same places with the same labels, so an item is under the same day on every form factor.
- **The cards are the phone's cards.** Only their arrangement differs. The time column leaves out the time zone, which
  every card already shows.
- **There is no swipe on a schedule card.** Every action is on its long press menu.
- **Scroll to now** is offered through the same `listRef` the plain list takes, in terms of the original items.

The day chips are centered on a tablet when they all fit. Otherwise they scroll.

### Rooms

A screen of its own, opened from the schedule's Actions menu on a tablet. Rooms go down the left with their deck, hours
across the top, and an event is a block as wide as it is long. It shows events only, whichever sources the schedule's
filter has picked, because LFGs and private events don't have a room of their own.

- **Overlapping events in a room stack**, and the rest share a line. `buildRoomRows` (`src/Libraries/ScheduleRooms.ts`)
  works out the lanes.
- **Positions are minutes of real time from the start of the cruise day**, so a 23 or 25 hour day needs no special case.
- **The hours move sideways with a pan gesture** beside the native vertical scroll, as in the Day Planner, so one drag
  moves both and the room names and hours stay in view.
- **It opens near now on today, or near the first event on another day.** Events that run most of the day don't count as
  the first.
- **Today has a line at the current time**, behind the events, as the Day Planner has.
- **A block's title stays in view** while any of the block is, so a long event can be read from anywhere along it.
- **Opening an event moves the hours only if the side pane would cover it.**

## An event on a whole page

An event, LFG or private event opened as a whole page, with room for two columns by the page's own measured width, has
its details (time, place, type and the rows that act on them) in the narrow column of the `sidebar` preset, and its
Description and People in the wide one. In the schedule's side pane, on a phone, or when it has no description and
nobody to list, it is the one column it always was.

## The Today screen

A phone stacks the Today cards. A tablet puts them side by side, so more of them are in view. `getTodayColumns` decides
from the space beside the rail and from which cards are showing.

- **From 1000**, there are three: the day's information (date, announcements, theme), then alerts and general cards
  (welcome, role summaries), then the planner. The planner is at most as wide as a list pane, and never more than a
  third.
- **Narrower**, there are two columns, with the planner at the top of the second.
- **Alerts come before other cards.** Time warnings and the app update notice lead their column, below only the date.
- **An empty column is never drawn.** From 1000, with no alerts or general cards, the day's information and the
  planner share the screen equally. The theme stays with the day's information.
- **The cards say the same as on a phone.** Only the planner differs: it shows five hours instead of three.

## The profile

A phone stacks the profile in one column. A tablet arranges it by its own measured width, since it can fill the window or
sit beside a list.

- **The user's message spans the top** of every column.
- **With room for two columns**, the picture, name, About and links are on the left, and the private note and the fields
  are on the right, in the `equal` preset.

## The deck map

A phone shows the plan alone, with search and the decks in the header. With room for two columns, by the page's own
measured width, the search and the list of decks are a sidebar on the left, in the `sidebar` preset, and the plan takes
the rest of the width and all of the height, since a plan is tall and narrow. Search and Decks then leave the header.

- **The plan keeps its proportions.** A portrait plan fills its width and scrolls. A landscape one is held to what fits
  the height, and without the sidebar a tablet holds the plan to the reading column. `getDeckPlanMaxWidth` decides.
- **The search stays in the sidebar** and its results push the decks down. Picking a result clears it.
- **A location keeps its place.** The plan is drawn again when the sidebar comes or goes, and scrolls back to the
  location it was opened with or that was searched for, but not after a deck was picked by hand.

## Daily themes

A phone lists the themes in one column. A tablet shows the same cards as a grid across the whole width beside the
rail, as many to a row as `CARD_GRID_MIN_ITEM_WIDTH` allows, under the band that says which day it is. A theme opens as
a page of its own, not in a pane. With room for two columns, by the page's measured width, its picture is beside the
title and info in the `sidebar` preset, the picture taking the wider column. A theme without a picture stays in the
reading column.

## Moderate screens

A phone stacks a moderate screen's groups in one column. With room for two columns, by the page's own measured width,
`ModerationContentLayoutView` puts what the content is on the left (the content, its history or participants, and its
author) and what to do about it on the right (the reports, then visibility and state, or a user's access), in the
`equal` preset. Every moderate screen goes through it, so they all split the same way. A profile being moderated spans
the top, since it arranges itself by its own width.

## Feedback reports

A phone shows a shadow event feedback report as one group of rows. With room for two columns, by the page's own measured
width, the facts about the event are on the left and what the host wrote is on the right, in the `equal` preset.

## Setup

A phone shows each setup step on its own. A tablet frames the steps with the app artwork, name and version and the list
of the flow's steps, drawn by `OobeFrameView` as the setup navigator's `layout`.

- **With room for two panes**, by the split view's rule on the whole window (setup has no rail), the frame is a sidebar
  the width of a side pane and the step is beside it. With less, such as an iPad in portrait, the frame is a band across
  the top and the step is below it. The step keeps the window's width class, so `AppView` puts it in the reading column.
- **The steps come from one table**, `src/Libraries/Onboarding/OobeSteps.ts`, with the list for each flow. First run is
  the same on land and on ship. The current step is read from the setup stack's state, so a screen never says which one
  it is. A help page opened from a step keeps that step current.
- **The list is an indicator.** Its steps can't be tapped, because the ones before a commit can't be gone back to.
- **The frame shows the artwork and version**, so the welcome screens leave theirs out, and the version keeps the welcome
  screen's secret skip while that step is on screen.
- **The screens stay mounted when the frame changes**, on rotation say, and get the safe-area insets less the edge the
  frame already clears.

## Split view

A tablet draws Seamail, Forums, the Directory, Favorite Users, Server Admin, Shadow Event Feedback, Quartermastarr, Board Games, Puzzle Hunts, Dining Menus, Settings,
the Help manual and the Moderator tools as a list beside a detail when there are 840 dp beside the rail. The list pane is about a third of that space, kept to the width of
a phone, and the detail pane is the rest. What is in each pane, and what Back does, is in
[Tabs and Back](tabs-and-back.md#split-view).

- **Each pane lays out against its own width**, as a sheet does, through `FormFactorWidthProvider`. The list pane is a
  phone's width and shows a phone's rows and New button.
- **A pane has no content column.** It is already narrower than the window, so its content fills it edge to edge.
- **Banners are drawn once, across both panes.** The split view draws `AppBanners` below the two headers and the unsaved
  changes warning below the panes. `AppView` leaves room for them inside a pane instead of drawing its own. Which banner
  goes where is in [Screens](../../conventions/interface/screens.md#banners).
- **The keyboard moves only the detail pane.** Only the chat screens have a keyboard-avoiding view, and the list pane has
  none.
- **Both panes' headers are the same height**, so the one global header height that `AppView` publishes is right for either.

### The side pane

Schedule, LFG and Performers split the other way round: the list, Rooms or Day Planner takes the wide part, and what is opened from it
shows in a pane on the right, the width of a larger phone. The rules above apply, except for these:

- **The pane is there only while something is open.** Closing it gives the width back. A list that has to rearrange for
  that width keeps the pane on screen until it is ready (`holdPane`), so both change in one frame with no blank between.
- **Cards keep their size and their left edge.** The pane leaves room for fewer columns, and the rest wrap. Performer
  cards are small enough to be sized from the width with no pane (`getFixedGridLayout`). The schedule's are sized from
  the width beside it. See [The schedule grid](#the-schedule-grid).
- **The wide pane keeps the window's width class.** If it changed as the pane came and went, the grid would turn into the
  phone's list and lose the reader's place.
- **Titles in the pane start at the left**, because a centered one would run under the header's buttons.

## Sheets and menus

A bottom sheet or menu is narrower than the window, so it supplies its own measured width and its content adapts to
that. It is classified with the 600dp cutoff, not the window's 720dp. The navigation chrome always follows the window.

## Navigation chrome

A phone has the bottom bar and a modal drawer. A tablet at medium or expanded width has the rail instead, which
sits beside the content and opens over it. How the rail behaves is in [Tabs and Back](tabs-and-back.md).

The width class doesn't account for the rail. It can't, because the class decides whether there is a rail. Anything that computes pixels uses
`useAvailableWidth`, which does account for it. Only the closed rail counts: opening it must never change the layout of
a screen.

Android reserves the left edge of the screen for its Back gesture, and the rail sits right there. The app reclaims a band
in the middle of the rail so it can be dragged. Android limits how tall that band can be, so a swipe elsewhere on that
edge still goes Back.

## The bottom inset

| Where                           | What clears the home indicator               |
| ------------------------------- | -------------------------------------------- |
| Above the bottom bar            | The bar                                      |
| A phone screen outside the tabs | `AppView`, with padding                      |
| Beside the rail                 | The content itself, which scrolls underneath |

In the last case, anything pinned to the bottom of the screen has to clear the inset itself. The shared scroll views,
lists, composer and floating buttons already do.
