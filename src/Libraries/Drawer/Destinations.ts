import {getRailTapAction, isStackAtRoot, type RailTapAction} from '#src/Libraries/Layout/NavRail';
import {CommonStackComponents} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import type {DestinationStackParamList} from '#src/Navigation/Stacks/Destination/DestinationStackComponents';
import {MainStackComponents} from '#src/Navigation/Stacks/Main/MainStackComponents';

/**
 * Drawer destinations: the top-level places the drawer and the rail list beside the five tabs, such as Directory, Photo
 * Stream and Settings (Layout.md section 7.2). Each one is a hidden tab of its own, on every chrome, whose stack starts
 * at the destination's screen. That tab is the destination's identity: which one is open is the focused tab's name, and
 * each keeps its own history while the user is elsewhere. These are the pure rules; the React Navigation plumbing is
 * `useOpenDestination` and `DestinationStackNavigator`.
 */

/**
 * The root screen of every destination, by drawer row key. Every destination has a route name of its own (Favorite
 * Users is `UserFavoritesScreen`, not a mode of the user list), so a route name is enough to find its destination.
 */
export const DESTINATION_SCREENS = {
  profile: CommonStackComponents.userSelfProfileScreen,
  directory: MainStackComponents.userDirectoryScreen,
  favorites: CommonStackComponents.userFavoritesScreen,
  performers: MainStackComponents.performerListScreen,
  quartermaster: MainStackComponents.quartermasterListScreen,
  photostream: MainStackComponents.photostreamScreen,
  microkaraoke: MainStackComponents.microKaraokeListScreen,
  boardgames: MainStackComponents.boardgameListScreen,
  karaoke: MainStackComponents.karaokePerformanceListScreen,
  dailyThemes: CommonStackComponents.dailyThemesScreen,
  hunts: MainStackComponents.huntListScreen,
  map: CommonStackComponents.mapScreen,
  time: CommonStackComponents.mainTimeZoneScreen,
  faq: MainStackComponents.faqScreen,
  codeOfConduct: MainStackComponents.conductScreen,
  help: CommonStackComponents.helpIndexScreen,
  eventFeedback: CommonStackComponents.eventFeedbackSelectScreen,
  performerSelf: CommonStackComponents.performerSelfScreen,
  shutternauts: CommonStackComponents.shutternautHomeScreen,
  regCodes: CommonStackComponents.regCodeManageScreen,
  huntManage: CommonStackComponents.huntManageScreen,
  communitySupport: CommonStackComponents.communitySupportHomeScreen,
  moderator: CommonStackComponents.moderatorHomeScreen,
  admin: CommonStackComponents.adminScreen,
  settings: MainStackComponents.mainSettingsScreen,
} as const satisfies Record<string, keyof DestinationStackParamList>;

export type DestinationKey = keyof typeof DESTINATION_SCREENS;

/**
 * The linkable screens that belong inside a destination, beside its root screen: the ones the app pushes from it, such
 * as Board Games' guide or a Quartermastarr item. A link to one opens it in the destination's tab with the root
 * beneath, so Back goes to the root and the destination stays highlighted. Screens that are not listed, such as a
 * user's profile, open on the tab the link finds them in.
 */
export const DESTINATION_CHILD_SCREENS = {
  profile: [CommonStackComponents.userProfileEditScreen],
  directory: [CommonStackComponents.usersList],
  performers: [CommonStackComponents.performerScreen],
  quartermaster: [
    CommonStackComponents.quartermasterItemScreen,
    CommonStackComponents.quartermasterCreateScreen,
    CommonStackComponents.quartermasterEditScreen,
  ],
  boardgames: [
    MainStackComponents.boardgameRecommendScreen,
    MainStackComponents.boardgameExpansionsScreen,
    MainStackComponents.boardgameCreateLfgScreen,
  ],
  karaoke: [
    MainStackComponents.karaokeSearchScreen,
    MainStackComponents.karaokeFavoritesListScreen,
    MainStackComponents.karaokeLogPerformanceScreen,
  ],
  hunts: [CommonStackComponents.huntScreen, CommonStackComponents.huntPuzzleScreen],
  eventFeedback: [CommonStackComponents.eventFeedbackFormScreen],
  shutternauts: [CommonStackComponents.shutternautManageScreen],
  regCodes: [CommonStackComponents.userRegCodeScreen],
  communitySupport: [
    CommonStackComponents.communitySupportReportsScreen,
    CommonStackComponents.communitySupportReportScreen,
    CommonStackComponents.communitySupportReportCreateScreen,
    CommonStackComponents.communitySupportActionLogScreen,
  ],
  moderator: [
    CommonStackComponents.moderatorReportsScreen,
    CommonStackComponents.moderatorLogScreen,
    CommonStackComponents.moderatorGuideScreen,
  ],
} as const satisfies Partial<Record<DestinationKey, readonly (keyof DestinationStackParamList)[]>>;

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

/** The parts of a tab navigator's state these rules read. A tab's nested stack state exists once it has mounted. */
export interface TabStateLike {
  index: number;
  routes: {
    key: string;
    name: string;
    state?: {key?: string; index?: number; routes: {key?: string; name: string}[]};
  }[];
}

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

/** A destination tab's link config: its stack opens at the root screen, whatever a link adds on top of it. */
export interface DestinationLinkConfig {
  initialRouteName: string;
  screens: Record<string, unknown>;
}

/**
 * Splits the Today tab's deep link screens into the ones that stay there and one config per destination tab, so a link
 * to a destination's root path (`/photostream`, `/settings/...`) resolves into that destination's tab, and a link to
 * one of its child screens (`DESTINATION_CHILD_SCREENS`) resolves into the same tab with the root beneath it. The
 * paths are written once, in the Today config, and moved from there.
 *
 * @param homeScreens The Today tab's `screens` link config, keyed by route name.
 */
export const splitDestinationLinkScreens = <T extends Record<string, unknown>>(
  homeScreens: T,
): {home: Partial<T>; destinations: Partial<Record<DestinationTabName, DestinationLinkConfig>>} => {
  const home: Partial<T> = {...homeScreens};
  const destinations: Partial<Record<DestinationTabName, DestinationLinkConfig>> = {};
  const has = (screen: string) => Object.prototype.hasOwnProperty.call(homeScreens, screen);
  for (const key of DESTINATION_KEYS) {
    const root = DESTINATION_SCREENS[key];
    if (!has(root)) {
      continue;
    }
    const children: readonly string[] =
      (DESTINATION_CHILD_SCREENS as Partial<Record<DestinationKey, readonly string[]>>)[key] ?? [];
    const screens: Record<string, unknown> = {[root]: homeScreens[root]};
    delete home[root];
    for (const child of children.filter(has)) {
      screens[child] = homeScreens[child];
      delete home[child];
    }
    destinations[getDestinationTabName(key)] = {initialRouteName: root, screens};
  }
  return {home, destinations};
};
