# Lists

Chats and threads use `ChatList`, which has rules of its own. See [Chat List](../../architecture/interface/chat-list.md).

## Pull to refresh

Use `useRefresh()` with `AppRefreshControl`.

The spinner is only for a refresh the user asked for. Never drive it from a query's `isFetching`, or background updates
will make it flash. For the first, empty load, use `isLoading`.

Never turn the spinner on from code, for a bulk action or for loading the next page. On iOS that moves the list. Disable
the controls with the mutation's own state instead.

## When a list moves

The user owns the scroll position and the order they are reading in. A write can change what a row says, but never where
the rows are.

- **The cache keeps the server's order.** A reducer puts a changed row where the server's sort for that query would put
  it, as soon as the write lands. See [Cache and State](../data/cache-and-state.md).
- **A mounted list holds its order until a refresh.** Rows keep the order they were shown in, and their contents still
  come from the cache, so a reply updates the count without moving the row. This covers a list that is out of sight
  under another screen, so Back finds it as it was left. The held order is display only. It never goes into the cache.
- **Only the user refreshes the order.** Pulling to refresh, a screen's reload button, changing the sort or filter,
  tapping the focused tab, and opening the screen again all take the cache's order. A background refetch never does: it
  updates the rows and leaves the order held. A list remounted because a tablet crossed between one pane and two keeps
  its held order, as it keeps its place.
- **A new row goes where it sorts**, never to the top by default. Place it by its neighbors in the cache's order, ignoring
  rows that are being held out of place. A removed row goes at once.
- **The rows on screen stay still when a row arrives above them**, which is FlashList's `maintainVisibleContentPosition`.
  A list that is already at its top stays at its top, so a new first row shows.
- **Only the user scrolls a list to the top**: pulling to refresh, the scroll button, a tap on the focused tab or on the
  list's own header, or a new sort or filter. Nothing else does, including creating something from that list. Don't call
  `requestScrollToTop` after a write. The list can be on screen in another pane, or the user can be on their way back to
  their place in it. If the user needs to know that a write worked, open what they made or show a snackbar.

On a tablet the list is on screen beside what it opened, so anything that moves it is a jump the user sees. Check list
changes in a split view as well as on a phone.

## Tapping the header on an iPad

On an iPad, a tap on a header scrolls the scroll views below it to the top, including hidden ones such as a closed
drawer. In a split view only the pane that was tapped scrolls. A tap on a header button counts too, because React Native
passes the touch on to iOS ([react-native#56061](https://github.com/facebook/react-native/issues/56061)).

- **Set `scrollsToTop={false}`** on overlays, nested scrollers and lists that keep their own position.
  `ScrollingContentView` already does.
- **Turn it off on a list while its header holds actions on its rows**, such as the buttons of selection mode. Marking
  rows read must not send the list to the top.
- **Sort, search and menu buttons are accepted.** Tapping one in a list's own header also scrolls that list to the top.
  Don't work around it.

## Row padding

Put a row's side padding on the row, never on a container around the list. The press highlight fills the row, so inside a
padded container it stops short of the edges. Around a user search bar, whose results are rows, use
`<PaddedContentView padSides={false}>`. The search bar has its own margin.

## Swipeable rows

Build them on `BaseSwipeable`, not on a gesture of your own.

- **Key each row by its item's ID and nothing else.** Adding state such as "muted" to the key remounts the row while it is
  still closing.
- **Give the row an opaque background**, or the swipe buttons show through it. A `style` passed to `ListItem` replaces its
  right padding, so add `commonStyles.paddingRightSmall` back.
- **Close with `close()`, never `reset()`.** `reset()` leaves the row swallowing the next tap.
- **To open a screen, navigate and then close.** Closing first makes the two animations compete.
- **To change something, close and then mutate.** The change may remove the row before the request finishes.
- **Read the pending state from the mutation:** `mutation.isPending && mutation.variables?.id === itemId`. Lists reuse
  rows, so local state would show up on someone else's row. Use one mutation per action.

If an animation or gesture bug only happens on one Android device, check whether its animations are turned off:
`adb shell settings get global transition_animation_scale`. `BaseSwipeable` avoids the library's own handling of that
setting, because it could leave a row stuck half open.
