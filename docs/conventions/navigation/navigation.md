# Navigation

Every screen has a path, and the app opens every screen by its path. Links, notifications and buttons therefore all behave
the same way. How tabs, the rail and Back behave is in
[Tabs and Back](../../architecture/interface/tabs-and-back.md).

## Navigating by path

```ts
const openPath = useOpenPath();
openPath(AppPaths.forumThread(forumID));
```

- Use `openPath` from `src/Libraries/OpenPath.ts` in code that isn't inside a screen.
- **`mode: 'replace'`** is for a form that hands over to what it created.
- **`mode: 'popToOrPush'`** goes back to the screen if it is already open below. Use it between screens that link to each
  other, such as an LFG and its chat. React Navigation's `popTo()` isn't the same: it replaces the current screen when it
  can't find the target.
- **`inTab: true`** opens the screen in its own tab, for a tap that means "take me there".
- **A drawer destination opens in its own tab**, never on top of the current one. Deck Map is the exception, because
  content opens it at a location.
- **A one-time effect isn't part of a path.** A press on the focused tab sends its list to the top with
  `requestScrollToTopOfRoute`. Never do that after a write. See [Lists](../interface/lists.md#when-a-list-moves).

Lint stops you from opening a screen by name.

## The route table

`ROUTES` in `src/Navigation/RouteTable/RouteTable.ts` is the one place that says what a screen is called, where it lives and
which links open it. Everything else is worked out from it. The fields are documented in `RouteSpec.ts`.

To add a screen:

1. Add an entry to `ROUTES`. Order matters: put a path that could match another's URL after it.
2. Register the component in the stack that the entry names.
3. If it takes params, add a schema in `src/Navigation/RouteParams`.
4. Add a builder to `AppPaths`.
5. Add its URLs to `specs/LinkTable.json`.

Unit tests fail until these agree.

Mark a screen `internal: true` if no link may open it, such as a step of the setup flow.

Mark a screen `pane: 'list'` if it is a list to pick from and the pick should open beside it on a tablet: the Seamail list,
the forum categories, a category, the Directory. Mark it `pane: 'main'` if it needs the wide part of the screen and what it opens should
show in a narrow pane on its right: the schedule, the Day Planner, the LFG list, the performers. Everything else is a detail and needs
nothing. Only two kinds of stack draw panes, and each reads only its own value: `createSplitStackNavigator` (`'list'`,
Seamail, Forums, the user lists, Settings and Help) and `createSidePaneStackNavigator` (`'main'`, Schedule, LFG and Performers). A narrow window ignores the field. How
the panes behave is in [Tabs and Back](../../architecture/interface/tabs-and-back.md#split-view).

In the left pane `openPath` replaces the right pane instead of stacking on it, so open a pick the same way as anywhere
else. That includes the items of a menu opened there. A form or search that a list opens is a detail: it opens on the right.

`specs/LinkTable.json` lists what every URL does. A row that records a known bug has a `knownIssue`, so fixing the bug means
editing the row.

## Route params

- **Every param is a simple value that fits in a URL**: a string, number, boolean or string enum. Pass an ID, never an
  object, and let the screen load it with `LoadGateView`.
- **If you already have the object, put it in the cache before opening the screen.** Use the "prime" action in that
  feature's cache reducer, such as `primeFezDetail`. It is marked stale, so the screen still refreshes it.
- **Several user IDs go in one param**, built with `joinUserIDs()`.
- **Secrets never go in a param.** Keep them in memory, as `src/Libraries/Account/PendingSignIn.ts` does.

## What a link may set

- **Some params are for the app only**, such as acting as a privileged account. They are removed from links that come from
  outside the app or from user content, and kept on paths the app builds itself.
- **`/moderator/seamail` and `/communitysupport/seamail` are the exception.** They match the web UI and choose the
  account from the path. That is safe because Swiftarr checks the user's role on every request.
- **Until setup is finished, every link is dropped** except the one to setup itself. Links aren't saved for later.

## Old links

- **Don't add a redirect or shim for a link that has changed.** The app sails once a year, so almost nobody holds an old
  link. Change the path and let the old one stop working, unless you are asked to keep it.
- **A link the current server or web UI still sends isn't an old one.** Open it in a native screen when the app has one,
  with an alias in the route table.

## MenuContextBridge

Paper draws a menu's items outside the screen that opened it. Hooks in those items would see the top of the app instead of
the screen, so opening a screen could crash. TypeScript can't tell.

`AppMenu` fixes this for you. A raw Paper `Menu` has to do two things:

```tsx
const bridged = useMenuContextBridge();
return (
  <Menu visible={visible} onDismiss={closeMenu} anchor={anchor} bottomInset={useMenuBottomInset()}>
    <MenuContextBridge bridged={bridged}>{/* items */}</MenuContextBridge>
  </Menu>
);
```

- The bridge must be the menu's only direct child, which lint checks.
- `bottomInset` keeps the menu above the tab bar.
- If a menu item reads a new screen-level context, add that context to the bridge. Otherwise the item gets its default
  value.
- Anything else drawn in a Paper `Portal` has the same problem. The snackbar isn't, on purpose.

## Switching accounts

Switching account or server rebuilds every screen. Don't use a screen's `navigation` after awaiting a switch.

- To keep the user's place, pass `{preserveNavigation: true}`, and open the screen you want to land on before you switch.
- State that has to survive a switch belongs above `SessionBoundaryProvider`.
