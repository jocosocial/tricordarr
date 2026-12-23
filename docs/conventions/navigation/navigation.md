# Navigation

## Nested navigators vs the root container

Screens live in nested stacks (Schedule, LFG, Settings, Chat, …) that sit under `NavigationContainer`. In a screen, `useNavigation()`, `useCommonStack()`, `useSettingsStack()`, and the other stack hooks return **that nested stack**. `goBack()` / `pop()` then pop the screen the user is looking at.

`useCommonStack()` is only a typed `useNavigation()`:

```ts
export const useCommonStack = () => useNavigation<StackNavigationProp<CommonStackParamList>>();
```

It does not search for a “common” navigator. It returns whatever `NavigationContext` is nearest.

## Paper portals remount outside those stacks

react-native-paper `Menu` (and anything else wrapped in Paper's `<Portal>`) is remounted at `Portal.Host` in `ShellProvider`, which wraps `RootStackNavigator` but is **not** inside a tab or stack navigator:

```
NavigationContainer          ← root NavigationContext
  PaperProvider
    ShellProvider
      Portal.Host            ← menus remount here
        RootStackNavigator
          Bottom tabs
            Schedule / LFG / … stacks
              PersonalEventScreen, LfgScreen, …
```

Paper's `PortalManager` re-renders portal children from its own state at the host, so the only React contexts that survive are Paper's theme and settings. Hooks in a component that **mounts in the portal** (menu items) see the root container, not the nested stack. TypeScript still types `useCommonStack()` as the common stack, so this compiles and then does the wrong thing:

- `push()` is `undefined` on the root container: tapping the item hard-crashes (`undefined is not a function`)
- `getState().routes` is OOBE / main tabs / lighter — not `PersonalEventScreen`
- `goBack()` / `pop()` run on the **root** stack

The same applies to every provider mounted below the host. Screen-scoped providers (`ElevationProvider`, `ForumComposerProvider`, `SelectionProvider`, `MentionTextFieldProvider`) are invisible to a portaled item, which silently reads the context's default value.

### `MenuContextBridge`

The children elements still come from the menu, which is in the navigator tree, so a provider placed **inside** the Menu travels into the portal with them. `src/Components/Menus/MenuContextBridge.tsx` has two halves:

- `useMenuContextBridge()` runs in the **menu component** (in the tree) and captures `NavigationContext`, `NavigationRouteContext`, `ElevationContext` and `ForumComposerContext`.
- `<MenuContextBridge bridged={...}>` is rendered **inside** the Menu and re-provides those values around the children.

The split matters: the bridge component is itself portaled, so it cannot read the contexts on its own. The values have to arrive as a prop from the hook. (The first version read them inside the bridge and crashed exactly like the un-bridged code.) With both halves in place, menu items use the normal hooks (`useCommonStack()`, `useFezAlert()`, `useElevation()`, `useForumComposer()`) and nothing needs to be drilled in as a prop.

```tsx
const bridged = useMenuContextBridge();
return (
  <Menu visible={visible} onDismiss={closeMenu} anchor={anchor}>
    <MenuContextBridge bridged={bridged}>{/* items */}</MenuContextBridge>
  </Menu>
);
```

- `AppMenu` does both halves automatically.
- A raw Paper `<Menu>` must render `<MenuContextBridge>` as its **only** direct child (see `EventCardActionsMenu`, `ForumPostActionsMenu`, `DayPlannerCardActionsMenu`). A `no-restricted-syntax` rule in `.eslintrc.js` flags any other element, fragment or `{expression}` child of a raw `Menu`, so a missing bridge fails lint rather than crashing on tap.
- Only the contexts listed in the bridge are carried. A new screen-scoped provider whose value a menu item reads must be added there, or the item reads the default.
- Moving `Portal.Host` is not the fix: it has to sit above the navigators so menus can paint over the header and tab bar.
- The app snackbar is **not** portaled. `AppView` renders `AppSnackbar` inline as its last child, so it pins to the bottom of the screen content (just above the tab bar) and keeps every context. Keep it that way; a portaled snackbar would lose them again.

Closures created in the menu itself were always fine, and still are; the bridge is what makes hooks inside the items safe too.

### Keeping menus above the tab bar

Paper's `Menu` decides whether to open below or above its anchor by measuring against `Dimensions.get('window')`. With Android edge-to-edge that height includes the system navigation bar, and Paper has no idea there is a bottom tab bar, so a menu opened low on the screen used to draw over the tab bar or underneath the 3-button navigation bar. Our `react-native-paper` patch adds a `bottomInset` prop to `Menu` that is subtracted from the usable window height (the keyboard height wins when it is larger), so Paper flips or shifts the menu upward instead.

- `useMenuBottomInset()` (`src/Hooks/Menu/useMenuBottomInset.ts`) returns the tab bar height inside a tab navigator, else the bottom safe area inset. Call it in the menu component, next to `useMenuContextBridge()`, because the portaled children cannot read the tab bar context.
- `AppMenu` passes it automatically. A raw Paper `<Menu>` must pass `bottomInset={useMenuBottomInset()}` itself; without it the patch falls back to the bottom safe area inset, which clears the navigation bar but not the tab bar.

The top edge works the same way in reverse. Paper only keeps a menu off the top of the window when it opens below its anchor, so a menu flipped above a low anchor, or anchored by long-press coordinates near the top (the Day Planner), could draw under the status bar or camera cutout. The patch also adds a `topInset` prop, defaulting to the top safe area inset, and clamps the menu below it (shrinking it into a scrollable menu if it no longer fits). Because the default comes from `useSafeAreaInsets()` inside `Menu` itself, no call site needs to pass anything.

`Alert.alert` is not a portal. Destructive confirms that run from a screen or header-menu parent should use stack hooks (`useNavigation()`, `useCommonStack()`, …), not NavigationRef.

To pop past a named screen in the **current** stack (for example leave a private event from participation, which sits on top of `personalEventScreen`):

```ts
const state = navigation.getState();
const routeIndex = state.routes.findIndex(
  route => route.name === CommonStackComponents.personalEventScreen,
);
if (routeIndex > 0) {
  navigation.pop(state.index - routeIndex + 1);
} else {
  navigation.goBack();
}
```

## The route table

`src/Navigation/RouteTable/RouteTable.ts` is the one place a screen's identity is written down. `ROUTES` has one entry per
route name, built with the helpers of `RouteSpec.ts`:

```ts
ForumThreadScreen: shared('ForumsTab', {
  path: 'forum/:forumID',
  uuid: true,
  query: {schema: ForumThreadQuerySchema, keys: ['initialReadCount', 'initialPostCount', 'asPrivilegedUser']},
  params: ForumThreadParamsSchema,
}),
```

**Fields.**

- **Where it lives** (the helper you call, `Place` in `RouteSpec.ts`):
  - `root(...)`: directly under the root container (Lighter, the setup flow's welcome screen).
  - `tabRoot(tab)`: the first screen of a main tab's stack.
  - `tabOnly(tab)`: a screen only that tab's stack registers (the Forums-only lists).
  - `shared(tab)`: a content screen every stack registers, pushed in place. A link from outside opens it in `tab`,
    with that tab's root beneath.
  - `destination(key)`: the root of a drawer destination, a hidden tab of its own. `pushed: true` is Deck Map only.
  - `child(key)`: a screen a destination pushes. A link opens the destination's tab with its root beneath. The Settings
    pages are `child('settings', ...)` like any other: screens of the Settings tab's own stack, one level, with
    `stack: 'settings'` for the ones only that tab registers (`SettingsDestinationScreens`) and none for the
    ones every stack registers (Image, Time, Cruise, Notification Log), which an in-app tap pushes in place like any common screen.
  - `unlinked()`: registered, no place in a link. Nothing uses it now: a screen no link may open is internal (below).
- **`path`**: the pattern without the leading slash. Absent for a screen no path can open. `uuid: true` makes every param a
  UUID, so `/forum/search` does not open the thread screen; `constraints` gives a regex for a param that is not (a numeric
  ID, the LFG endpoint). `aliases` are other patterns for the same screen, written with their own regexes (the web UI's
  `/directory`). `linkPath` is the pattern the linking config reads when it is not `path` plus constraints (the report
  pages, the `*` catch-all); such a screen has no `AppPaths` builder.
- **`query`, `parse`, `stringify`**: which query params a link may carry, read back through the schema (`queryParse`), and
  any other path-or-query to param conversion (`endpoint`, `closed`).
- **`params`**: the screen's route params schema (`src/Navigation/RouteParams`), the type of its `ParamList` entry. An object
  schema, with `.optional()` when the screen can open with no params; a screen with none leaves it off and takes
  `undefined`. `TestRouteTable` checks every path param and query key is a field of it. Fields are primitives a URL can
  carry; a Tricordarr-only type is schema-first with `z.infer`.
- **`nested`**: `'oobe'` or `'tabs'` on the two screens that host another navigator; their params are that
  navigator's `NavigatorScreenParams`.
- **`stack`**: which stacks register the screen, when `place` does not say (`LoginScreen` in both the setup flow and Settings, a Settings page only the Settings tab
  registers).

**What is derived** (nothing below is written by hand):

| Was | Is now |
| --- | --- |
| `allRoutes`, `pushableRoutes`, `getPath` (`RouteDefinitions.ts`) | derived from `path` and `isPushable` |
| `DESTINATION_SCREENS`, `DESTINATION_CHILD_SCREENS`, `PUSHED_DESTINATION_ROOTS` | derived from `destination`, `child`, `pushed` |
| the linking config, `uuidPath`, `splitDestinationLinkScreens` (`Linking.ts`) | built by `getDestinationLinkConfigs` and the tab configs from each entry's place |
| `TAB_ROOT_SCREENS` | derived from the `tabRoot` entries |
| which list registers a screen | `withoutForeignDestinationRoots(..., list)` drops what the table does not place in that list |
| `ScreenName` and the `*StackParamList` types (`RouteTypes.ts`) | `keyof typeof ROUTES`; `ParamListFor<stacks>` is each registered screen's `z.infer` of `params` |
| the screen-name enums (`CommonStackComponents`, `ForumStackComponents`, ...) | `screenNamesOf(stack)` (`ScreenNames.ts`): an object of `forumThreadScreen: 'ForumThreadScreen'`, with a same-named type for the union of names |
| the `AppPaths` builders' path filling | `buildPath(screen, params)` (`AppPaths.ts`): path params fill the pattern through `stringify`, the rest go on the query |

**Screen names.** `CommonStackComponents.forumThreadScreen` is a value (`'ForumThreadScreen'`) and its stack's name type
(`CommonStackComponents` as a type is the union of names). The key is the screen name with a lowercase first letter, so
there is no separate list to keep. TypeScript has no enum-member types for an object, so a screen's name as a type is
`typeof CommonStackComponents.forumThreadScreen`, as in `StackScreenProps<CommonStackParamList, typeof
CommonStackComponents.forumThreadScreen>`. Each stack's object holds the screens that stack registers itself (`common`
holds the shared ones, `forum` the Forums-only lists), and each stack's `ParamList` is its own plus the common ones.
`TestRouteTable` checks that each navigator's source registers exactly the screens the table puts in it.

**What is not derived.** `AppPaths` keeps one named, typed builder per screen (the call-site API, with its query types);
each is a one-line `buildPath` call, which refuses a param the screen does not have. The drawer's rows and `TAB_ICONS` keep
their labels, icons and role gates, which are presentation, keyed by the destination keys and tabs the table defines. The
table is plain TypeScript, not generated: types can express every derivation, so there is no codegen step to forget.

**Adding or moving a screen.** Add an entry to `ROUTES` and register its component in the navigator or `CommonScreens` of
the stack the entry names (`TestRouteTable` fails until both agree). The entry gives its name, its stack, its params type
and its path; nothing else is written for the name or the `ParamList`. Choose its `place`, give it a `path` if a link can
open it, add its params schema to `src/Navigation/RouteParams/` if it takes any, and add rows to `specs/LinkTable.json`
(`TestLinkTable` fails until the table has a row for it). Moving it between tabs or into a destination is an edit of its `place`, not of five tables.
Entries are read in order, so put a path that could match another's URL after it.

**Internal paths.** Every screen has a path, because the app opens every screen by path. A screen that no link from outside
the app and no link in user content may open (the setup flow's steps, which need `mode`, a server and session state; the
developer tools; a phone call; the recovery key, whose secret is held in memory and not in the path; the form that creates a
performer) has `internal: true` on its entry. Its path is still in the linking config, so `openPath` and `resolveInAppLink`
read it, but `getExternalLinkState` (the linking config's `getStateFromPath`, which every system link, universal link and
tapped notification goes through) returns nothing for it, and `openAppUrl` refuses it. `TestInternalPaths` proves a URL
cannot open such a screen.

## Navigating by path

Call sites do not `push(CommonStackComponents.x, params)`. They name a path with `AppPaths` and hand it to `useOpenPath()` (in a component) or `openPath()` (in `src/Libraries/OpenPath.ts`, for code outside any stack such as the rail's menus). So the only code that knows how a screen is opened is the helper, which is what a move to file-based routing changes.

```ts
const openPath = useOpenPath();
openPath(AppPaths.forumThread(forumID, {initialReadCount}));
openPath(AppPaths.fezChat(fezID, fezType, {initialReadCount}), {mode: 'popToOrPush'});
```

- **Paths** come from `src/Libraries/AppPaths.ts`: one typed builder per screen, each a `buildPath` call (`getPath` and the entry's `stringify`), so a path is written once and agrees with `resolveInAppLink` and with a link from outside. A param that is not in the path goes on the query, encoded for `QueryDecoding`. Its type is a `<Name>QuerySchema` in `src/Navigation/RouteParams/` (the screen's full `<Name>ParamsSchema`, which `useRouteParams` reads, extends it), and the route table's `query` entry reads it back with `queryParse(schema, ...keys)`, so a number, boolean or enum arrives as the type the screen expects. A new query param needs a schema field, a `query` key on its screen's entry in the route table, and a round-trip case in `TestAppPaths`. `asPrivilegedUser` and `intent` may only travel on paths the app builds: `externalLinkPath` (`InAppLink.ts`) strips them from links that arrive from outside and `openAppUrl` strips them from links in content.
- **What opening does** (`planPath`, `src/Libraries/OpenPath.ts`), decided from `resolveInAppLink`: a drawer destination's root opens its tab with the `useOpenDestination` rules; a main tab's root, with no params, focuses the tab; a common screen, or one the current stack registers (a Forums-only list from the Forums tab), is pushed on the current stack; anything else navigates the way a link does, through the linking config.
- **Modes** (`options.mode`), for a screen of the current stack: `push` (default), `replace` (a create form handing over to what it made: `navigation.replace`) and `popToOrPush`. `popToOrPush` walks the **current** stack backward and pops to the same screen with the same path params (LFG details from its chat, and the reverse), or pushes it. Same-stack only; it does not jump tabs. Do not use React Navigation 7 `navigation.popTo()` for this: when the target is missing, `POP_TO` **replaces** the current screen instead of pushing on top of it.
- **Every screen opens by path.** Nothing in `src` outside the navigation plumbing calls `push`, `navigate`, `replace`, `popTo`,
  `jumpTo` or `dispatch` with a screen name, passes a screen name as a prop (a help screen is a `helpPath`, a list row a
  `navPath`), or dispatches a `StackActions` / `CommonActions` action. ESLint enforces it (`no-restricted-syntax` in
  `.eslintrc.js`), with these files as the only exceptions: `OpenPath.ts`, `useOpenPath.ts`, `Navigation.ts`,
  `NavigationRef.ts`, `useRailTabPress.ts`, `useOpenDestination.ts`, `useDestinationBack.ts`, `AppBottomTabBar.tsx`,
  `BottomTabNavigator.tsx` and `RootStackNavigator.tsx`. A new call site uses `AppPaths`; a screen with a path but no builder
  gets one in `AppPaths.ts`. A create form that is an edit screen's `create` alias (`adminAnnouncementCreate`) is built with
  `buildAliasPath`. A few paths are written by hand because `buildPath` encodes slashes: the report form (`report`, whose
  content type can be `lfg/post`) and the users list (`usersList`, the web UI's `blocks` and `mutes`). A screen with only a `linkPath`
  (the report form, the users list) is still a screen of the current stack when that stack has it.
- **`inTab`** (`options.inTab`) opens the screen in its own tab the way a link does, instead of pushing it onto the current
  stack or only focusing the tab: the Schedule from a Today card, the Home tab from the announcement notification, the
  KrakenTalk call screens from a call that was answered elsewhere. `mode: 'replace'` on a main tab's root replaces the root
  stack's screen with the tabs, which is how the setup flow ends.
- **Not in a path**: a one-time effect is not where a screen is. Scroll-to-top is an event (`requestScrollToTop`, see "Scroll-to-top"); a timestamp `intent` stays a `setParams`. A secret (a token, `recoveryKey`) is never a param.

## What to use instead (portal / non-stack code)

`src/Libraries/NavigationRef.ts` holds `navigationRef` on `NavigationContainer`. It is navigation plumbing: code that is **not** inside a nested stack (LinkingProvider, CallProvider, NotificationDataListener, the rail's menus) opens a screen with `openPath` from `src/Libraries/OpenPath.ts`, which acts on the stack the user is looking at. The ref has no `push` or `navigate` helper any more.

Inside a menu, rely on `MenuContextBridge` (above) rather than NavigationRef. Outside a menu, do not call `useCommonStack()` / `useNavigation()` from a component that itself mounts in a portal unless something re-provides the context there.

Screens, headers, and `Alert.alert` callbacks in those parents should keep using the stack hooks.

## Scroll-to-top

Asking a list to go back to its top is an event, not a place, so it is not a route param and does not go through the navigators. `src/Libraries/ScrollToTop.ts` is a small emitter:

- **Sending.** `requestScrollToTop(screenName, ...)` asks every mounted screen with one of those route names, in any tab, for example a create form telling `lfgListScreen` that a row was added. An optional last argument limits it to screens whose route params match (`lfgJoinedListScrollFilter`). `requestScrollToTopOfRoute(routeKey)` asks exactly one route, which is what a press on the focused tab or drawer destination uses for its root. Both are plain functions, callable from anywhere.
- **Receiving.** A screen calls `useScrollToTopSignal()` (`src/Hooks/List`) and passes the value to its list, which scrolls in an effect keyed on it. The hook matches requests against the screen's own route, so a list component shared by several screens only moves on the one that was asked. A screen that does not call it, or is not mounted, ignores the request.

## Session switches remount the root navigator

`SessionBoundaryProvider` (`src/Context/Providers/SessionBoundaryProvider.tsx`) keys everything beneath it on `sessionID`, `RootStackNavigator` included. Switching accounts or servers therefore unmounts the navigator and mounts a fresh one under the same `NavigationContainer`: navigation state resets to the root's initial route (home, or OOBE if it has not been completed). `NavigationProvider`, `navigationRef` and `linking` sit above the key and survive, so `navigationRef` calls made after the remount work; screens and stack hooks from before it are gone, so do not use them after an `await switchTo...()`.

A flow that switches mid-stack and wants to keep its place (Settings > Server URL) passes `{preserveNavigation: true}`. That calls `stashNavigationState()` before the switch and `RootStackNavigator` `resetRoot`s the stashed state once it has mounted. Push the screen you want to land on *before* switching so it is in the stashed state.

Anything that must outlive a switch belongs above `SessionBoundaryProvider`. The setup flow is the example: its commit step creates the session, which remounts the navigators, so `OobeProvider.resumeMode` tells the fresh `OobeStackNavigator` to start at the session step, and in which mode. Prefer that (flow position as state above the scope) over stashing navigation state for anything new.

## Link table

`specs/LinkTable.json` is the golden table of how every URL the app accepts resolves: one row per URL with the tab, the route stack, the focused screen, its params, and what tapping the link inside the app does, as `planPath` decides it with no current stack known (`push` in place, `destination` or `tab` switch, `linking` through the linking config, `none` for a path that matches no route). It is written in paths, route names and params only, so the same rows can be run against another router. `__tests__/unit/TestLinkTable.ts` checks every row against `getStateFromPath(…, navigationLinking.config)` (with the account marker removed first, as `NavigationProvider` does) and `resolveInAppLink`, and fails if a route in `allRoutes` or a screen in the linking config has no row.

Add a row when you add a route or an alias. The values were generated from current behavior and reviewed by hand; a row that records behavior that looks wrong carries a `knownIssue` saying why, so fixing the bug means editing the row. `SiteUILinkScreen` is the web view that unmatched URLs fall through to, and a row with no `screen` matches nothing. The web UI's old `/fez/...` pages are gone from Swiftarr (its site routes for LFGs are all under `lfg`), so a stray `/fez` link is an unknown path like any other and has no row.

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

## Links that arrive before setup is done

While first-run setup is incomplete (`oobeCompleted` is false) `NavigationProvider`'s linking filter (`shouldRouteIncomingLink`) routes only `tricordarr://oobe`. Every other link, app-scheme or universal, is dropped: its state would replace the setup route or open a screen with no session behind it. Links are not held for after setup.

## The setup flow

One root-level stack, `OobeStackNavigator`, serves first-run setup, boarding from pre-registration and Add Account. Which one is running is the `mode` route param (`OnboardingMode`). The banner and the account switcher push it over the app with `navigateToBoarding()` / `navigateToAddAccount()`, so backing out returns to where the user was. See [Accounts and Sessions](../../architecture/app/accounts-and-sessions.md), "The setup flow".

## Tablet chrome: the rail

`getShellLayout` (`src/Libraries/Layout/ShellLayout.ts`, read through `useNavChrome()` / `useShellLayout().navChrome`) picks one of two chromes. See also [Layout](../../architecture/interface/layout.md) and [Tablet Navigation](../../decisions/tablet-navigation.md).

| `navChrome` | When | Tabs | Modal drawer |
|---|---|---|---|
| `bottomBar` | Every phone, a rotated phone, a tablet at a compact width | Bottom tab bar | Header hamburger only (no edge swipe), default width, no Main section |
| `rail` | A tablet device at `medium`/`expanded` | Top rows of the docked rail | None (the rail holds every drawer destination) |

### The switch

- `TABLET_PUSH_ANIMATION` in `src/Libraries/Layout/Transitions.ts`, `'slideFade' | 'none'`, currently `'slideFade'`. How a screen pushed onto a stack animates on the rail chrome (a short slide with a fade; `'none'` turns it off). Phones keep the platform default. It is merged into the shared `screenOptions` (`StyleProvider`), so every stack gets it.

### The rail chrome

- **One custom tab bar.** `AppTabBar` returns `AppBottomTabBar` or `AppNavigationRail`. `BottomTabNavigator` sets `tabBarPosition: 'left'` on the rail chrome, so React Navigation lays the rail out as a column beside the scenes and reads `BottomTabBarHeightContext` as 0 (`AppView` pads nothing for a bar, `AppSnackbar` and `useMenuBottomInset` need no change). `AppTabBar` sets `footerHeight` to 0 while there is no bottom bar, and publishes the tab navigator's `navigation`, `state` and `descriptors` to `TabBarPropsContext` (`TabBarPropsProvider` in `ShellProvider`) for the rail to read.
- **The rail is a layout sibling, not an overlay.** Scenes, headers included, are narrower than the window. It is 56pt collapsed and 256pt expanded plus the left safe-area inset; the hamburger docks it open and the content reflows. No scrim. `useRailWidth` gives the settled width and `BottomTabNavigator` publishes it through `RailInsetContext`, so `useAvailableWidth` follows the toggle (0 on the bottom bar chrome, and on root-stack screens above the tabs).
- **Expanded state persists.** `DrawerProvider` reads and writes `userPreferences.navRailExpanded` in the app config (`useConfig`), default collapsed. `railExpanded` / `setRailExpanded` / `toggleRailExpanded` come from `useDrawer()`. Navigating never collapses the rail, and a chrome flip leaves it alone.
- **Contents.** Every drawer destination: `useDrawerSections` (the drawer's data and role gating, with Main first) through `buildRailEntries` (a fixed-height, 24pt band between sections: a hairline whose title fades in with the rail's width, so rows never shift) in one vertical `ScrollView`. Rows are `NavigationRailRow`. Presses are `useDrawerItemPress` (a destination opens its hidden destination tab, see "Drawer destinations").
- **Header.** `useStackHeaderHeight` makes the rail's header block exactly a stack header tall, so its hairline lines up with each screen header's. The hamburger (`NavigationRailHamburger`, privileged alert dot while collapsed) is in its corner.
- **Footer.** `NavigationRailFooter` is fixed below the scroll view: the pinned drawer items Help Manual then Settings (`RAIL_PINNED_ITEMS` / `findRailPinnedItems`; `buildRailEntries` leaves them out of the list, rail only; press is `useDrawerItemPress`, so each highlights while its destination tab is the focused one), Notifications and Account, which are `NotificationsMenu` and `MainAccountMenu` with a `renderAnchor` prop. Those menus open screens with `openPath`, since the rail sits outside every stack. On the rail chrome the Today header omits both (`navChromeHasRailFooter`).
- **Right edge.** The rail's vertical hairline is on the body below the header block, so it starts at the header's hairline and never crosses the header band.
- **Chrome color.** On the rail chrome `screenOptions` gives stack headers the rail's `elevation.level2` with no shadow and one hairline; phones are unchanged.
- **Tab presses.** `useRailTabPress` (rule `getRailTapAction`): focused at its root scrolls to top (`requestScrollToTopOfRoute` on the tab's root route), focused but deep pops that stack to top, otherwise navigates. It emits `tabPress` first so `useBlockTabPress` guards still work.
- **No modal drawer.** `getLeftMainHeaderButtons` returns nothing on the rail chrome and `AppDrawer` never opens there (`DrawerProvider` closes it if the chrome flips to the rail while it is open). The phone's drawer opens by the hamburger only; edge swiping is off (`swipeEnabled={false}`).
- **Swipe the rail.** The rail is itself the gesture surface (rail chrome only): a `Gesture.Pan()` over the whole rail (`activeOffsetX` 10, `failOffsetY` 10), so vertical list scrolling and taps still work. It drives the rail's Reanimated width on the UI thread, clamped to 56..256 plus the safe-area inset (`clampRailDragWidth`), and on release snaps by the midpoint or a fling over 500 pt/s (`getRailSnapExpanded`), persisting `railExpanded` through `setRailExpanded` and animating as the hamburger does (instantly under reduced motion). `RailInsetContext` stays on the settled width. It is not the content's left edge because that edge belongs to the iOS stack back swipe, which that gesture would fight on every pushed screen.
- **Android Back gesture.** The left edge is the system Back gesture zone, so `useRailGestureExclusion` excludes a band from it: the vertical middle of the rail's list, at most 200dp (the system's per-edge cap), full rail width, via the native `setGestureExclusionRect` (Android only; iOS no-op; cleared on unmount). The middle is where a thumb rests and leaves the top and bottom to the system.
- **Tap the gutter to collapse.** While expanded, a tap in the empty strip left of the content column collapses the rail (`useGutterTapCollapse` in `AppViewColumn`, plain RN touch events so scrolling and the back swipe are untouched).
- **Testing hooks.** testIDs `navigationRailHamburger-button`, `navigationRail-<item key>-button` (for example `navigationRail-tab-HomeTab-button`, `navigationRailHelp-button` and `navigationRailSettings-button`, both in the footer), `navigationRailNotifications-button`, `navigationRailAccount-button`, `navigationRailList-scrollView`, `navigationRail-view` (the whole rail, for swipes).

### Drawer destinations

Every drawer destination is a **hidden tab of its own**, on every chrome (Bluesky's secondary tabs). The reasons are in [Every Drawer Destination Is a Tab](../../decisions/drawer-destinations.md).

- **The tabs.** `DESTINATION_SCREENS` (`src/Libraries/Drawer/Destinations.ts`) maps a drawer row key to its root screen. `BottomTabNavigator` renders a `<Key>Destination` tab for each one over `DestinationStackNavigator`, which starts at the destination its tab belongs to and holds `CommonScreens`. `getTabBarItems` / `getVisibleTabState` drop them from the bottom bar and the rail's Main section.
- **One home per destination.** A root is registered only in its own tab's stack: `CommonScreens(Stack, ownRoot)` drops every other destination root (`withoutForeignDestinationRoots`), and only `DestinationStackNavigator` passes an `ownRoot`. Never `push` a root, in a card, menu, banner or list row: call `useOpenDestination()` (or `openPath(AppPaths.settings())`, which does the same). A root is not in `pushableRoutes`, so an in-app link to one resolves through the linking config into its tab. The exception is Deck Map (`PUSHED_DESTINATION_ROOTS`), which content screens push at a location. A menu that opens a destination from a screen on another tab closes itself, since switching tabs leaves it mounted. `TestDestinationRoots` guards all of this.
- **Phone reset.** On the bottom bar chrome, pressing a main tab pops every destination tab's stack to its root (`getDestinationStacksToReset`, in `BottomTabNavigator`'s `tabPress` listener), Settings included; the rail chrome keeps each destination's history. Drawer opens and Back do not reset.
- **Back.** One rule set, amended from #758's plain `'history'` (reason below):
  1. Back inside a tab pops that tab's stack to its root.
  2. Back at a non-Today tab root retraces the tabs visited since the user was last on Today, most recent first, and always ends at Today.
  3. Arriving at Today by any route clears that trail, so Back from Today never goes to another tab ("forward").
  4. Back at Today's root with nothing else open (no drawer, lightbox, bottom sheet, menu or FAB group) exits the app; it never exits anywhere else.
  `TAB_BACK_BEHAVIOR` (`Destinations.ts`) is the tab navigator's `backBehavior`, one switch: `'history'` (current) or `'firstRoute'` (Back goes to Today). Rules 2 and 3 are `'history'` plus `withTodayHistoryFloor` (`src/Libraries/Drawer/TabHistory.ts`), a pure override of the tab router (`UNSTABLE_router` in `BottomTabNavigator`) that keeps Today as the first history entry and its only entry while Today is focused. Why: with plain `'history'`, pressing Today after another tab (say, after a notification opened an event) put Today after that tab, so Back from Today returned to it. Rule 4 is the system's default: `NavigationProvider` registers no Back handler. An open drawer, lightbox, bottom sheet or FAB group each take Back first (`useBackHandler`), and the React Navigation container takes it wherever there is something to pop. (Until 2026-12-22 `NavigationProvider` consumed Back at the root so the app never exited.) On the bottom bar chrome a destination root's header shows a Back arrow instead of the hamburger (`DestinationRootBackButton`, from `DestinationStackNavigator`), calling `useDestinationBack`: back at the tab level (rule 2), or Today when the tab has no history. The hook also takes over the Android hardware Back on the root so it matches the arrow.
- **One route name per destination.** Destinations are told apart by route name alone. A new destination needs a route of its own, not a param mode of a shared screen (Favorite Users is `UserFavoritesScreen`).
- **Pressing.** `useDrawerItemPress` calls `useOpenDestination` for a row with a `destination`: it emits `tabPress` for that tab, then switches to it (keeping its history), or pops it to its root when it is already focused, or at the root asks it to scroll to top (`requestScrollToTopOfRoute`).
- **Highlight.** `useDrawerTabs().activeDestination` is the focused destination tab, from the tab navigator state that `AppTabBar` publishes to `TabBarPropsContext` on every chrome. The bottom bar draws no tab active meanwhile.
- **Account menu and other Settings entry points.** `MainAccountMenu`'s Your Profile and Settings open their destination tabs. A Settings page opened from outside Settings (Manage Account, Login, Register, the notification items, the account switcher, a revoked-session sign-in) goes through `openPath` with an `AppPaths` builder (`AppPaths.login()`, `AppPaths.accountManagement()`, ...). From another tab the Settings pages are not in the current stack, so the plan is the linking config: it navigates into the Settings tab with the page on top of the Settings root (`initial: false`, so a tab that was never opened mounts its root first) and pops back to a copy of the page that is already open (`pop: true`). From inside the Settings tab the page is a screen of the stack, so the call sites that want no duplicate pass `{mode: 'popToOrPush'}`. Use it for any new link into Settings; do not push Settings pages onto another tab's stack.
- **Settings is a destination like the rest.** Its root is `SettingsScreen` (path `settings`) in `CommonScreens`, and its pages are registered in the same tab stack by `SettingsDestinationScreens`, which `DestinationStackNavigator` renders only for the Settings tab. There is no navigator nested in the root screen, so the destination rules (root Back arrow, phone reset, press to pop to root) need no Settings case.
- **Deep links.** Plain linking config, built from the route table: a `destination` entry's path goes under its own tab's config, so `/photostream` resolves into `PhotostreamDestination` and a warm link pops back to the root (React Navigation's `pop: true`). The screens a destination pushes (its `child` entries, such as `/boardgames/guide` or `/quartermaster/create`) move into the same tab config, whose `initialRouteName` is the root, so a link to one opens it in that tab with the root beneath and Back goes to the root. Everything else, such as `/user/:id`, resolves as before. `openAppUrl` still pushes pushable routes onto the current stack.

### Screens without the tabs

Only the root stack's other screens lose the tab navigator: `OobeStackNavigator` (setup, boarding, Add Account) and `LighterScreen`. Both are deliberate full-screen exceptions, and sit outside `RailInsetContext` so they use the whole window. Anything new added to the root stack above the tabs will not have a rail or the tab navigator's tabs.

### The bottom inset

With no bottom bar (`rail`) `AppView` no longer pads the bottom safe-area inset with a painted strip; content runs to the window edge and clears the inset itself through `ScreenBottomInsetContext` (scroll containers pad their content, the composer, FABs and snackbar sit above it). Phones keep the strip outside the tabs. See [Layout](../../architecture/interface/layout.md) and `getScreenBottomInset` in `src/Libraries/Layout/BottomInset.ts`.
