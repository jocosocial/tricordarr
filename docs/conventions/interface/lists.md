# Lists

Chats and threads use `ChatList`, which has rules of its own. See [Chat List](../../architecture/interface/chat-list.md).

## Pull to refresh

Use `useRefresh()` with `AppRefreshControl`.

The spinner is only for a refresh the user asked for. Never drive it from a query's `isFetching`, or background updates
will make it flash. For the first, empty load, use `isLoading`.

## Tapping the header on an iPad

On an iPad, tapping the navigation header scrolls every mounted scroll view to the top, even ones that aren't visible. Set
`scrollsToTop={false}` on overlays, nested scrollers and lists that keep their own position. `ScrollingContentView`
already does.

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
