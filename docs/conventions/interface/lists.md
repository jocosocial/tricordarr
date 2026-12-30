# Lists

Chats and threads use `ChatList`, which has rules of its own. See [Chat List](../../architecture/interface/chat-list.md).

## Pull to refresh

Use `useRefresh()` with `AppRefreshControl`.

The spinner is only for a refresh the user asked for. Never drive it from a query's `isFetching`, or background updates
will make it flash. For the first, empty load, use `isLoading`.

Never turn the spinner on from code, for a bulk action or for loading the next page. On iOS that moves the list. Disable
the controls with the mutation's own state instead.

## Bulk actions

A bulk action on a selection reports its `Promise.allSettled` results to the handler from `useDeselectOnAction()`, which
ends selection mode if the user wants that. Don't clear the selection yourself.

A bulk action follows [When a list moves](#when-a-list-moves) whether its writes succeed or fail. Until the user
refreshes, a row leaves only because it no longer belongs to the list.

- **Don't refetch or invalidate after the batch.** The mutation hooks write the cache. The server may sort a changed row
  somewhere else, such as a muted thread at the end of its category, so a refetch takes it off the loaded pages.
- **Send every write with `isBulk: true`.** A failed write undoes itself and invalidates, and this keeps that from
  refetching. See [Cache and State](../data/cache-and-state.md#optimistic-cache-updates).
- **Add a new set of selection buttons to `TestBulkActions`**, which presses every button and checks its writes. Name the
  file `*SelectionHeaderButtons.tsx` so the test finds it.

## When a list moves

The user owns the scroll position and the order they are reading in. A write can change what a row says, but never where
the rows are.

- **The cache keeps the server's order.** A reducer puts a changed row where the server's sort for that query would put
  it, as soon as the write lands. See [Cache and State](../data/cache-and-state.md).
- **A mounted list holds its order.** Set `holdOrder` on `AppFlashList`. Rows keep the order they were shown in, and
  their contents still come from the cache, so a reply updates the count without moving the row. The hold lasts as long
  as the list is mounted: under another screen, in another tab, and while the app is in the background. A background
  refetch updates the rows and leaves the order held. The held order is display only. It never goes into the cache.
- **Going to the top takes the cache's order.** To the user, "take me to the top" and "show me what is new" are one
  request. Pulling to refresh, a screen's reload button, the scroll button, a tap on the focused tab or on an
  iPhone's status bar, and a new sort or filter all do both. Dragging to the top does not: the rows would change places under
  the finger. Pass the sort and filter as `orderKey`, and the scroll-to-top signal as `scrollToTopIntent`, so the list
  does the two together.
- **Opening the screen again takes the cache's order.** A list remounted because a tablet crossed between one pane and
  two is the exception. It keeps its held order, as it keeps its place.
- **A new row goes where it sorts**, never to the top by default. It goes before the row that follows it in the cache,
  skipping rows that are being held out of place. A newly loaded page goes at the end. A removed row goes at once.
- **A new first row shows at once on a list that rests at its top.** The rows move down to make room. Anywhere else the
  rows on screen stay still when a row arrives above them, which is FlashList's `maintainVisibleContentPosition`.
  Leave it on for a list that holds its order. On a list that doesn't, it follows the first row on screen when the
  cache moves that row, which is why those lists turn it off.
- **Nothing else scrolls a list to the top**, including creating something from that list. Don't call
  `requestScrollToTop` after a write. The list can be on screen in another pane, or the user can be on their way back to
  their place in it. If the user needs to know that a write worked, open what they made or show a snackbar.
- **Give the list its rows while rendering**, with `useMemo`. Rows copied into state in an effect arrive one render
  after the sort or refresh that produced them, and the list holds the old order.
- **Search results don't hold.** Every search is a new list.
- **A list in time order under day or time dividers doesn't hold.** A row whose time changed would stay under the wrong
  divider. The cache moves a row there only when its time is edited.
- **A list that isn't an `AppFlashList` calls `useHeldOrder` itself**, and releases the order where it scrolls to the
  top.

On a tablet the list is on screen beside what it opened, so anything that moves it is a jump the user sees. Check list
changes in a split view as well as on a phone.

## Tapping the status bar

On an iPhone, a tap on the status bar scrolls the screen's main list to the top. On an iPad iOS does the same for a tap
anywhere on the header, and that includes its buttons: React Native's `Pressable` handles the tap and still passes the
touch on to iOS ([react-native#56061](https://github.com/facebook/react-native/issues/56061)). Opening a filter menu
would lose the user's place.

- **Lists don't scroll to the top this way on an iPad.** `AppFlashList` and `AppScrollView` see to it, so a screen has
  nothing to set.
- **Nor does a `WebView`.** It has no prop for this, so our patch to `react-native-webview` turns it off.
- **Set `scrollsToTop={false}`** on a scroll view that is neither of those, and on overlays, nested scrollers and lists
  that keep their own position. iOS also ignores the tap when more than one scroll view on screen accepts it.
  `ScrollingContentView` already does.

## Row padding

Put a row's side padding on the row, never on a container around the list. The press highlight fills the row, so inside a
padded container it stops short of the edges. Around a user search bar, whose results are rows, use
`<PaddedContentView padSides={false}>`. The search bar has its own margin.

## Swipeable rows

Build them on `BaseSwipeable`, not on a gesture of your own.

- **A grip on the row's edge marks each side that swipes.** `BaseSwipeable` draws it, unless the user has turned grips off, so don't add your own. Pass a
  panel only when it renders a button, and `enabled={false}` when the row can't swipe, or the grip promises actions
  that aren't there. The grip sits in the row's side padding, so keep at least 10 on a side that swipes.
- **A list's actions go on the right** (swipe left), including removing, discarding and deleting.
- **Use the left only to separate.** When the same list also offers other actions, the action that removes, discards or
  deletes goes on the left and the others stay on the right. A secondary link or a second group of actions may also take
  the left of a row that already has a right side. No row in a list has a left side alone unless other rows of that list
  have both.
- **Decide the sides per list, not per row.** A row keeps its list's sides even when it has only one of the actions.
  Nothing temporary, such as a write in flight, moves a button to the other side.
- **Pre-registration never hides a panel or a button.** Show the buttons it rules out as disabled, so a row swipes the
  same way before the cruise as during it. Don't render them conditionally.
- **A list of people with actions uses `ManagedRowSwipeable`**, not buttons on the row. Its rows sit in a `RowGroup`,
  except in a long virtualized list. Removing someone from a group or role asks first
  when it is another user, and so does unlinking a performer. A swipe only reveals buttons, so nothing acts without a
  tap.
- **The first button of the right panel is at the outer edge.**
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
