import {getRailTapAction, isStackAtRoot, type RailTapAction} from '#src/Libraries/Layout/NavRail';
import type {RouteSpec} from '#src/Navigation/RouteTable/RouteSpec';
import {ROUTES} from '#src/Navigation/RouteTable/RouteTable';

/**
 * Drawer destinations: the top-level places beside the five tabs, such as Directory, Photo Stream and Settings (see
 * docs/decisions/drawer-destinations.md). The drawer and the rail list them, except Your Profile, which the account menu
 * opens. Each one is a hidden tab of its own, on every chrome, whose stack starts
 * at the destination's screen. That tab is the destination's identity: which one is open is the focused tab's name, and
 * each keeps its own history while the user is elsewhere. These are the pure rules; the React Navigation plumbing is
 * `useOpenDestination` and `DestinationStackNavigator`.
 */

type Routes = typeof ROUTES;

/** The route table's destination roots by drawer row key, as the types see them. */
type DestinationRoots = {
  [S in keyof Routes as Routes[S] extends {place: {kind: 'destination'; key: infer K extends string}} ? K : never]: S;
};

const ROUTE_ENTRIES = Object.entries(ROUTES) as [string, RouteSpec][];

/**
 * The root screen of every destination, by drawer row key. Every destination has a route name of its own (Favorite
 * Users is `UserFavoritesScreen`, not a mode of the user list), so a route name is enough to find its destination.
 * Derived from the route table: a screen declared `destination('key', ...)` there is the root of `key`.
 */
export const DESTINATION_SCREENS = Object.fromEntries(
  ROUTE_ENTRIES.flatMap(([screen, spec]) => (spec.place.kind === 'destination' ? [[spec.place.key, screen]] : [])),
) as DestinationRoots;

export type DestinationKey = keyof DestinationRoots;

/**
 * Destination roots that content screens also push onto whatever stack they are in, so they stay registered in every
 * stack beside their own tab: Deck Map, which an event, a profile or a Photo Stream image opens at a location. Every
 * other destination root is registered only in its own tab (see `isForeignDestinationRoot`), so it has one history and
 * one home, and anything that wants it opens its tab (`useOpenDestination`) rather than pushing it. Derived from
 * `pushed: true` in the route table.
 */
export const PUSHED_DESTINATION_ROOTS: readonly DestinationKey[] = ROUTE_ENTRIES.flatMap(([, spec]) =>
  spec.place.kind === 'destination' && spec.place.pushed ? [spec.place.key as DestinationKey] : [],
);

/**
 * Whether `screen` is a destination's root that a stack must not register: it is the root of a destination, is not one
 * of `PUSHED_DESTINATION_ROOTS`, and is not `ownRoot`, the root of the destination tab the stack belongs to (undefined
 * for a stack that is not a destination tab).
 */
export const isForeignDestinationRoot = (screen: string, ownRoot?: string): boolean =>
  screen !== ownRoot &&
  (Object.keys(DESTINATION_SCREENS) as DestinationKey[]).some(
    key => DESTINATION_SCREENS[key] === screen && !PUSHED_DESTINATION_ROOTS.includes(key),
  );

/**
 * THE switch for what Back does at the top of a tab (the tab navigator's `backBehavior`). The rules, in full:
 * 1. Back inside a tab pops that tab's stack to its root.
 * 2. Back at a non-Today tab root retraces the tabs visited since the user was last on Today, most recent first, and
 *    always ends at Today.
 * 3. Arriving at Today by any route clears that trail, so Back from Today never goes to another tab ("forward").
 * 4. Back at Today's root with nothing else open exits the app; it never exits anywhere else.
 * - `'history'`: rules 2 and 3, with `withTodayHistoryFloor` (TabHistory.ts) keeping Today as the floor. At a
 *   destination root on a phone that is the header Back arrow, and on Android the hardware Back.
 * - `'firstRoute'`: Back from any other tab goes to Today, wherever the user came from (the behavior before
 *   `'history'`).
 * Bluesky uses `'initialRoute'` (Home) with an always-visible arrow that calls `goBack()`.
 */
export const TAB_BACK_BEHAVIOR: 'history' | 'firstRoute' | 'initialRoute' | 'order' | 'none' = 'history';

/** What Back does at a destination's root: pop the tab history, or, when there is none, open Today. */
export type DestinationBackAction = 'goBack' | 'today';

/**
 * Back at the root of a destination's tab. When the tab navigator has somewhere to go back to (`historyLength` above
 * one) it goes back there, so the arrow and the Android hardware Back agree with `TAB_BACK_BEHAVIOR`. A destination
 * the app started in (a link, a notification) has no history, so Back opens Today instead of leaving the app.
 *
 * @param historyLength How many entries the tab navigator's history holds, the current tab included.
 */
export const getDestinationBackAction = (historyLength: number): DestinationBackAction =>
  historyLength > 1 ? 'goBack' : 'today';

/**
 * The linkable screens that belong inside a destination, beside its root screen: the ones the app pushes from it, such
 * as Board Games' guide or a Quartermastarr item. A link to one opens it in the destination's tab with the root
 * beneath, so Back goes to the root and the destination stays highlighted. Screens that are not listed, such as a
 * user's profile, open on the tab the link finds them in. Derived from `child('key', ...)` in the route table.
 */
export const DESTINATION_CHILD_SCREENS: Partial<Record<DestinationKey, readonly string[]>> = ROUTE_ENTRIES.reduce<
  Partial<Record<DestinationKey, string[]>>
>((children, [screen, spec]) => {
  if (spec.place.kind === 'child') {
    const key = spec.place.key as DestinationKey;
    children[key] = [...(children[key] ?? []), screen];
  }
  return children;
}, {});

/** The hidden tab route name of a destination, such as `PhotostreamDestination`. */
export type DestinationTabName = `${Capitalize<DestinationKey>}Destination`;

export const DESTINATION_KEYS = Object.keys(DESTINATION_SCREENS) as DestinationKey[];

/** Whether a drawer row key is a destination. */
export const isDestinationKey = (key: string): key is DestinationKey =>
  Object.prototype.hasOwnProperty.call(DESTINATION_SCREENS, key);

/** The hidden tab route name of a destination. */
export const getDestinationTabName = (key: DestinationKey): DestinationTabName =>
  `${key.charAt(0).toUpperCase()}${key.slice(1)}Destination` as DestinationTabName;

const DESTINATION_BY_TAB = new Map<string, DestinationKey>(
  DESTINATION_KEYS.map(key => [getDestinationTabName(key), key]),
);

/** The destination a tab route name belongs to, or undefined for one of the five main tabs. */
export const getDestinationForTab = (routeName: string | undefined): DestinationKey | undefined =>
  routeName === undefined ? undefined : DESTINATION_BY_TAB.get(routeName);

/** A stack navigator's state as these rules read it. */
export interface StackStateLike {
  key?: string;
  index?: number;
  routes: {key?: string; name: string; state?: StackStateLike}[];
}

/** The parts of a tab navigator's state these rules read. A tab's stack state exists once it has mounted. */
export interface TabStateLike {
  index: number;
  routes: {
    key: string;
    name: string;
    state?: StackStateLike;
  }[];
}

/**
 * The keys of the stacks to pop to their root when a main tab is pressed on the bottom bar chrome, so a destination the
 * user wandered into (Settings -> Drafts -> a thread) does not wait to greet them when they next open it from the
 * drawer. Covers every destination tab's stack, the focused one included (the press is about to leave it), only for
 * those that are deeper than their root. Rail chrome keeps each destination's history, so it does not call this.
 */
export const getDestinationStacksToReset = (tabState: TabStateLike | undefined): string[] => {
  const keys: string[] = [];
  tabState?.routes.forEach(route => {
    if (!getDestinationForTab(route.name) || !route.state) {
      return;
    }
    if (route.state.key && !isStackAtRoot(route.state)) {
      keys.push(route.state.key);
    }
  });
  return keys;
};

/** The destination whose tab is focused, which the drawer and rail draw active. Undefined while a main tab is. */
export const getFocusedDestination = (tabState: TabStateLike | undefined): DestinationKey | undefined =>
  getDestinationForTab(tabState?.routes[tabState.index]?.name);

/** What the tab navigator says about one destination's tab. */
export interface DestinationTabStatus {
  /** The tab route's key, which tab press events are addressed to. Absent if the navigator has no such tab. */
  routeKey?: string;
  /** The tab's stack state key, once the stack has mounted. Needed to pop it. */
  stackKey?: string;
  /** The key of the stack's root route (the destination screen), once mounted. Scroll-to-top is set on it. */
  rootKey?: string;
  /** The destination's tab is the focused tab. */
  focused: boolean;
  /** The tab's stack is on its root screen. True for a stack that has not mounted. */
  atRoot: boolean;
}

/** A destination tab's status from the tab navigator's state. */
export const getDestinationTabStatus = (
  tabState: TabStateLike | undefined,
  key: DestinationKey,
): DestinationTabStatus => {
  const tabName = getDestinationTabName(key);
  const route = tabState?.routes.find(candidate => candidate.name === tabName);
  if (!tabState || !route) {
    return {focused: false, atRoot: true};
  }
  return {
    routeKey: route.key,
    stackKey: route.state?.key,
    rootKey: route.state?.routes[0]?.key,
    focused: tabState.routes[tabState.index]?.key === route.key,
    atRoot: isStackAtRoot(route.state),
  };
};

/**
 * What pressing a destination's row does, with tab semantics: switch to its tab (keeping whatever the user left there),
 * or, when it is already focused, pop to its root, or at the root scroll to the top.
 */
export const getDestinationTapAction = (status: DestinationTabStatus): RailTapAction =>
  getRailTapAction({isFocused: status.focused, isAtRoot: status.atRoot});
