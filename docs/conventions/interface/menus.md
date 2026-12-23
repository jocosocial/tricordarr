# Menus

Use `AppMenu` with `useMenu` and `MenuAnchor`. A raw Paper `Menu` needs `MenuContextBridge`, which lint checks. See
[Navigation](../navigation/navigation.md#menucontextbridge).

## Order

- **Header buttons, from the right:** the three-dot menu, filter, search, then anything else. If Help would be the menu's
  only item, show a Help button in its place.
- **Items in a menu:** ordinary actions, actions that need a role, Share, then Help. Help is always last.
- **Actions that need a role** go together in one `PrivilegedMenuGroup`, whatever the roles are. Check each item's role
  where you add it, so the group can hide itself when it is empty.

## Closing

| Item | When it closes the menu |
|---|---|
| Changes something | When the request settles, in `onSettled` |
| Picks a filter | On tap, even when several can be picked |
| Does something local, such as Share | On tap |
| Opens a screen | Never. Leaving the screen is enough |

If an item has to close the menu before its request finishes, await `mutateAsync()` and continue after it.
[Cache and State](../data/cache-and-state.md#callbacks-passed-to-mutate-die-with-the-component) explains why.

## Toggles

A toggle such as Favorite is an ordinary `Menu.Item`. Its title changes with its state, and its icon comes from
`getStateLoadingIcon`.

If the title has to stay the same, as with Photographing, show the state with a leading check mark and a highlighted row
(`commonStyles.surfaceVariant`). `SelectableMenuItem` puts its check on the right and is only for filters, sorting and
pickers.

## Day Planner cards

List cards wrap themselves in their menu. A Day Planner card can't, because the wrapper collapses a card that is
positioned by percentage. The planner has one menu, opened where the user pressed, with the same items as the list.
