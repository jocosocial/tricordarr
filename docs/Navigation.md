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

To open a screen that may already be below the current one (for example LFG details from chat, or chat from LFG details), use `popToOrPush` in [`src/Libraries/Navigation.ts`](../src/Libraries/Navigation.ts). It walks the **current** stack backward and pops to a matching name+ID, or pushes if that screen is not already there. Same-stack only; it does not jump tabs.

Do not use React Navigation 7 `navigation.popTo()` for this. When the target is missing, `POP_TO` **replaces** the current screen instead of pushing on top of it.

```ts
popToOrPush(navigation, CommonStackComponents.lfgScreen, {fezID}, 'fezID');
```

`openFezParentScreen` / `openFezChatScreen` wrap that helper for LFG and private event chats.

## What to use instead (portal / non-stack code)

[`src/Libraries/NavigationRef.ts`](../src/Libraries/NavigationRef.ts) holds `navigationRef` on `NavigationContainer`. Use it from code that is **not** inside a nested stack: LinkingProvider, CallProvider, NotificationDataListener, and cross-tab `setParams`.

Inside a menu, rely on `MenuContextBridge` (above) rather than NavigationRef. Outside a menu, do not call `useCommonStack()` / `useNavigation()` from a component that itself mounts in a portal unless something re-provides the context there.

Screens, headers, and `Alert.alert` callbacks in those parents should keep using the stack hooks.

## Scroll-to-top

`useScrollToTopIntent` dispatches `setParams` via `navigationRef` so it can find `lfgListScreen` (and similar) in another tab. The target route may not be in the caller's navigator, so stack hooks are not enough.

## Session switches remount the root navigator

`SessionBoundaryProvider` (`src/Context/Providers/SessionBoundaryProvider.tsx`) keys everything beneath it on `sessionID`, `RootStackNavigator` included. Switching accounts or servers therefore unmounts the navigator and mounts a fresh one under the same `NavigationContainer`: navigation state resets to the root's initial route (home, or OOBE if it has not been completed). `NavigationProvider`, `navigationRef` and `linking` sit above the key and survive, so `navigationRef` calls made after the remount work; screens and stack hooks from before it are gone, so do not use them after an `await switchTo...()`.

A flow that switches mid-stack and wants to keep its place (Settings > Server URL) passes `{preserveNavigation: true}`. That calls `stashNavigationState()` before the switch and `RootStackNavigator` `resetRoot`s the stashed state once it has mounted. Push the screen you want to land on *before* switching so it is in the stashed state.

Anything that must outlive a switch belongs above `SessionBoundaryProvider`. The setup flow is the example: its commit step creates the session, which remounts the navigators, so `OobeProvider.resumeMode` tells the fresh `OobeStackNavigator` to start at the session step, and in which mode. Prefer that (flow position as state above the scope) over stashing navigation state for anything new.

## The setup flow

One root-level stack, `OobeStackNavigator`, serves first-run setup, boarding from pre-registration and Add Account. Which one is running is the `mode` route param (`OnboardingMode`). The banner and the account switcher push it over the app with `navigateToBoarding()` / `navigateToAddAccount()`, so backing out returns to where the user was. See [Accounts and Sessions](Accounts%20and%20Sessions.md), "The setup flow".

## Tablet chrome: drawer or rail

`getShellLayout` (`src/Libraries/Layout/ShellLayout.ts`, read through `useNavChrome()` / `useShellLayout().navChrome`) picks one of three chromes. The design record is [Layout](Specifications/Layout.md), section 7.

| `navChrome` | When | Tabs | Modal drawer |
|---|---|---|---|
| `bottomBar` | Every phone, a rotated phone, a tablet at a compact width | Bottom tab bar | Header hamburger only, default width, no Main section |
| `rail` | A tablet device at `medium`/`expanded`, **currently** | Top rows of the docked rail | None (the rail holds every drawer destination) |
| `drawer` | The same tablets when the switch below says `'drawer'` | Main section of the drawer | Header hamburger or left-edge swipe, 260pt front drawer over a scrim |

### The switches

- `TABLET_NAV_CHROME` in `src/Libraries/Layout/ShellLayout.ts`, `'rail' | 'drawer'`, currently `'rail'`. It is the only edit needed to change what a tablet gets; both chromes stay wired. Phones and compact widths ignore it.
- `TABLET_PUSH_ANIMATION` in `src/Libraries/Layout/Transitions.ts`, `'slideFade' | 'none'`, currently `'slideFade'`. How a screen pushed onto a stack animates on the two tablet chromes (a short slide with a fade; `'none'` turns it off). Phones keep the platform default. It is merged into the shared `screenOptions` (`StyleProvider`), so every stack gets it.

### The rail chrome

- **One custom tab bar.** `AppTabBar` returns `AppBottomTabBar`, `AppNavigationRail` or `null`. `BottomTabNavigator` sets `tabBarPosition: 'left'` on every chrome that is not `bottomBar`, so React Navigation lays the rail out as a column beside the scenes and reads `BottomTabBarHeightContext` as 0 (`AppView` pads nothing for a bar, `AppSnackbar` and `useMenuBottomInset` need no change). `AppTabBar` sets `footerHeight` to 0 while there is no bottom bar, and publishes the tab navigator's `navigation`, `state` and `descriptors` to `TabBarPropsContext` (`TabBarPropsProvider` in `ShellProvider`) for the rail and the drawer to read.
- **The rail is a layout sibling, not an overlay.** Scenes, headers included, are narrower than the window. It is 56pt collapsed and 256pt expanded plus the left safe-area inset; the hamburger docks it open and the content reflows. No scrim. `useRailWidth` gives the settled width and `BottomTabNavigator` publishes it through `RailInsetContext`, so `useAvailableWidth` follows the toggle (0 on any chrome without a rail, and on root-stack screens above the tabs).
- **Expanded state persists.** `DrawerProvider` reads and writes `userPreferences.navRailExpanded` in the app config (`useConfig`), default collapsed. `railExpanded` / `setRailExpanded` / `toggleRailExpanded` come from `useDrawer()`. Navigating never collapses the rail, and a chrome flip leaves it alone.
- **Contents.** Every drawer destination: `useDrawerSections` (the drawer's data and role gating, with Main first) through `buildRailEntries` (a fixed-height, 24pt band between sections: a hairline whose title fades in with the rail's width, so rows never shift) in one vertical `ScrollView`. Rows are `NavigationRailRow`. Presses are `useDrawerItemPress` (a destination opens in the hidden More tab, see "Drawer destinations").
- **Header.** `useStackHeaderHeight` makes the rail's header block exactly a stack header tall, so its hairline lines up with each screen header's. The hamburger (`NavigationRailHamburger`, privileged alert dot while collapsed) is in its corner.
- **Footer.** `NavigationRailFooter` is fixed below the scroll view: the pinned drawer items Help Manual then Settings (`RAIL_PINNED_ITEMS` / `findRailPinnedItems`; `buildRailEntries` leaves them out of the list, rail only; press is `useDrawerItemPress`, so each highlights while it is the More root), Notifications and Account, which are `NotificationsMenu` and `MainAccountMenu` with a `renderAnchor` prop. Those menus navigate through the `navigationRef` helpers (`push`, `navigate`), since the rail sits outside every stack. On the rail chrome the Today header omits both (`navChromeHasRailFooter`).
- **Right edge.** The rail's vertical hairline is on the body below the header block, so it starts at the header's hairline and never crosses the header band.
- **Chrome color.** On the rail chrome `screenOptions` gives stack headers the rail's `elevation.level2` with no shadow and one hairline; phones and the drawer chrome are unchanged.
- **Tab presses.** `useRailTabPress` (rule `getRailTapAction`): focused at its root scrolls to top (`useScrollToTopIntent` on the tab's root screen), focused but deep pops that stack to top, otherwise navigates. It emits `tabPress` first so `useBlockTabPress` guards still work.
- **No modal drawer, no edge swipe.** `getLeftMainHeaderButtons` returns nothing on the rail chrome, `AppDrawer` never opens there, and `navChromeAllowsDrawerSwipe` is `drawer` only.
- **Swipe the rail.** The rail is itself the gesture surface (rail chrome only): a `Gesture.Pan()` over the whole rail (`activeOffsetX` 10, `failOffsetY` 10), so vertical list scrolling and taps still work. It drives the rail's Reanimated width on the UI thread, clamped to 56..256 plus the safe-area inset (`clampRailDragWidth`), and on release snaps by the midpoint or a fling over 500 pt/s (`getRailSnapExpanded`), persisting `railExpanded` through `setRailExpanded` and animating as the hamburger does (instantly under reduced motion). `RailInsetContext` stays on the settled width. It is not the content's left edge because that edge belongs to the iOS stack back swipe, which that gesture would fight on every pushed screen. Layout.md 7.8.
- **Tap the gutter to collapse.** While expanded, a tap in the empty strip left of the content column collapses the rail (`useGutterTapCollapse` in `AppViewColumn`, plain RN touch events so scrolling and the back swipe are untouched). Layout.md 7.8.
- **Testing hooks.** testIDs `navigationRailHamburger-button`, `navigationRail-<item key>-button` (for example `navigationRail-tab-HomeTab-button`, `navigationRailHelp-button` and `navigationRailSettings-button`, both in the footer), `navigationRailNotifications-button`, `navigationRailAccount-button`, `navigationRailList-scrollView`, `navigationRail-view` (the whole rail, for swipes).

### The drawer chrome

- **No tab bar.** `AppTabBar` renders `null`; the tabs are the drawer's Main section.
- **Hamburger and swipe.** `getLeftMainHeaderButtons` in `DrawerProvider` renders the header hamburger on every chrome except `rail`; it toggles `drawerOpen`. `AppDrawer` opens only when `drawerOpen` and the chrome has a modal drawer (`isModalDrawerOpen`: not `rail`), and `DrawerProvider` closes it if the chrome flips while open. Edge swipe (`swipeEnabled`) is on only for `drawer` (`navChromeAllowsDrawerSwipe`) and only while the focused screen is at the root of its stacks (`useAtStackRoot`, `isNavStateAtStackRoot` in `src/Libraries/Drawer/DrawerSwipe.ts`), so a deeper screen's back gesture keeps the edge. The drawer is `drawerType='front'`, 260pt (`TABLET_DRAWER_WIDTH`).
- **The Main section.** `buildDrawerSections` (`src/Libraries/Drawer/DrawerSections.ts`) puts a `Main` section first, with Today, Forums, Seamail, LFG and Schedule as ordinary `PaperDrawer.Item` rows (badge in `right`, focused tab `active`), on `drawer` and `rail` chromes. **Never on compact**, whose bottom bar already shows the tabs.
- **How the drawer sees the tabs.** It lives above the navigators, so `AppTabBar` publishes the tab props to `TabBarPropsContext`. `useDrawerTabs` turns them into Main rows and a press handler. `useDrawerItemPress` closes the modal drawer after a press on this chrome.
- **One scrolling list.** `DrawerSectionList` is a single `ScrollView` (Main and everything below, to the version footer). The drawer's pan only activates on horizontal movement (`failOffsetY`), so vertical scrolling and swipe-to-close do not conflict.

### Drawer destinations

On the tablet chromes (`rail`, `drawer`) a destination is a top-level place in a **hidden More tab**; on compact there is no More tab and a row behaves as it always did. The design record is [Layout](Specifications/Layout.md), section 7.4.

- **The tab.** `BottomTabComponents.moreTab` is a `Tab.Screen` over `MoreStackNavigator` (the Main stack's destination screens via `MainDestinationScreens`, plus `CommonScreens`, with the shared `screenOptions`). It is never listed: `getTabBarItems` / `getVisibleTabState` drop it for the bottom bar, the rail and the drawer's Main section. `backBehavior` is `'firstRoute'`, so Android Back pops within a destination and, at a More root, goes to Today.
- **Row to route.** Every in-app `DrawerItem` carries a typed `target` from `DRAWER_TARGETS` (`src/Libraries/Drawer/DrawerTargets.ts`); it names the same screen the row's deep link resolves to (unit tested). Lighter and the Twitarr Web UI have none and open as before.
- **Pressing.** `useDrawerItemPress`, when `navChromeUsesMoreTab(navChrome)` and the row has a target, calls `useOpenMoreTarget`: it emits `tabPress` for the More tab, resets the More stack to exactly `[target]` and focuses the tab (no Back to Today). The row that is already the More root, with More focused, scrolls to top (at the root) or pops to top (deeper), like a tab re-press (`getMoreTapAction`). On compact the row still calls `openUrl(appUrl(...))` and pushes onto Today's stack.
- **Highlight.** `getMoreTabStatus` reads the first route of the More stack from the tab navigator state that `AppTabBar` publishes to `TabBarPropsContext`. `useDrawerTabs().moreRoot` (only while More is focused) goes into `buildDrawerSections`, which sets `active` on the row whose target matches (route plus the params the target defines, `drawerTargetMatchesRoot`). No main tab is focused then, so none highlights.
- **Account menu.** `MainAccountMenu`'s Your Profile and Settings use `useOpenMoreTarget` on a tablet chrome so they highlight too; Manage Account, Login, Register, Switch Account, Help and the notification items keep their navigation.
- **Chrome flip.** If the chrome becomes `bottomBar` while More is focused, `useLeaveMoreTabOnBottomBar` (in `AppTabBar`) focuses Today and pushes the More root destination onto its stack (deeper More screens are dropped), so the user is never left on a tab the bar cannot show.
- **Deep links.** On a tablet chrome a link whose resolved screen is exactly a drawer destination (same route and defining params as a `DRAWER_TARGETS` entry, so `/favorites` is Favorite Users and `/directory` the directory) opens like a rail press: More tab, stack reset to `[destination]`, row highlighted. The choke point is the `NavigationContainer` linking config (`NavigationProvider`): every link, cold start, link while running, notification tap and `linkTo` (`AccountLinkHandler`), goes through it. `getStateFromPathWithDrawerRedirect` rewrites the resolved state to the More tab's (a cold start hydrates from it), and `getActionFromStateWithDrawerRedirect` turns that into the rail's reset-and-focus (`getOpenMoreActions` in `MoreTab.ts`, shared with `useOpenMoreTarget`). The in-app link opener (`LinkingProvider.openAppUrl`, Markdown and Linkify links) pushes pushable routes directly, bypassing the config, so it asks `getDrawerRedirectForLinkRoute` first and opens through `openDrawerTargetFromLink`. The rules are pure (`DrawerLinkRedirect.ts`, tested against every drawer row's real link); the chrome is read at dispatch time by `getCurrentNavChrome` (window width and device, no React). Links to anything else (a thread, a profile by id, a seamail, a settings sub-page) and every link on the bottom bar chrome resolve as before and push onto the current stack. In-app pushes by code (a tapped username, `navigate`/`push`) are untouched. The twitarr Web UI opens its site URL and Lighter its root-stack screen.

### Screens without the tabs

Only the root stack's other screens lose the tab navigator: `OobeStackNavigator` (setup, boarding, Add Account) and `LighterScreen`. Both are deliberate full-screen exceptions, and sit outside `RailInsetContext` so they use the whole window. Anything new added to the root stack above the tabs will not have a rail or the tab navigator's drawer tabs.

### The bottom inset

With no bottom bar (`drawer`, `rail`) `AppView` no longer pads the bottom safe-area inset with a painted strip; content runs to the window edge and clears the inset itself through `ScreenBottomInsetContext` (scroll containers pad their content, the composer, FABs and snackbar sit above it). Phones keep the strip outside the tabs. See [Layout](Specifications/Layout.md), section 7.7, and `getScreenBottomInset` in `src/Libraries/Layout/BottomInset.ts`.
