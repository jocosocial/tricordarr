import {CommonStackComponents} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {MainStackComponents} from '#src/Navigation/Stacks/Main/MainStackComponents';
import type {MoreStackParamList} from '#src/Navigation/Stacks/More/MoreStackComponents';

/**
 * Where a drawer destination lives on a tablet chrome: a route of the hidden More tab's stack, with the params that
 * make it that destination (Layout.md section 7.4). The deep link a row also carries (`DrawerItem.url`) resolves to the
 * same screen, but pushes it onto Today's stack; this is the typed route the More tab resets its stack to instead.
 */
export interface DrawerTarget {
  name: keyof MoreStackParamList;
  params?: object;
}

/**
 * A target, with its route name checked against the More stack and its params against that screen's param list.
 * Used by the table below.
 */
const target = <K extends keyof MoreStackParamList>(name: K, params?: MoreStackParamList[K]): DrawerTarget => ({
  name,
  params,
});

/**
 * Every in-app drawer destination's target, by `DrawerItem.key`. A destination reached by two rows from one screen
 * differs by route (Performers and Performer Profile, Puzzle Hunts and Manage Puzzle Hunts) or by the params that
 * define it (Favorite Users is the user list in `favorite` mode), so each row can be told apart for highlighting. Rows
 * that are not in-app destinations (Lighter, the Twitarr Web UI, the Main tabs) have no entry.
 */
export const DRAWER_TARGETS: Record<string, DrawerTarget> = {
  profile: target(CommonStackComponents.userSelfProfileScreen),
  directory: target(MainStackComponents.userDirectoryScreen),
  favorites: target(CommonStackComponents.usersList, {mode: 'favorite'}),
  performers: target(MainStackComponents.performerListScreen),
  quartermaster: target(MainStackComponents.quartermasterListScreen),
  photostream: target(MainStackComponents.photostreamScreen),
  microkaraoke: target(MainStackComponents.microKaraokeListScreen),
  boardgames: target(MainStackComponents.boardgameListScreen),
  karaoke: target(MainStackComponents.karaokePerformanceListScreen),
  dailyThemes: target(CommonStackComponents.dailyThemesScreen),
  hunts: target(MainStackComponents.huntListScreen),
  map: target(CommonStackComponents.mapScreen),
  time: target(CommonStackComponents.mainTimeZoneScreen),
  faq: target(MainStackComponents.faqScreen),
  codeOfConduct: target(MainStackComponents.conductScreen),
  help: target(CommonStackComponents.helpIndexScreen),
  eventFeedback: target(CommonStackComponents.eventFeedbackSelectScreen),
  performerSelf: target(CommonStackComponents.performerSelfScreen),
  shutternauts: target(CommonStackComponents.shutternautHomeScreen),
  regCodes: target(CommonStackComponents.regCodeManageScreen),
  huntManage: target(CommonStackComponents.huntManageScreen),
  communitySupport: target(CommonStackComponents.communitySupportHomeScreen),
  moderator: target(CommonStackComponents.moderatorHomeScreen),
  admin: target(CommonStackComponents.adminScreen),
  settings: target(MainStackComponents.mainSettingsScreen),
};

/**
 * Whether a destination's target is the route (and params) the More stack currently has at its root. The route name
 * must be equal, and every param the target defines must be equal on the root, so Favorite Users does not light up for
 * the same screen showing blocks. Params on the root that the target does not mention are ignored: a screen's own
 * params (a scroll-to-top intent) do not make it a different destination.
 */
export const drawerTargetMatchesRoot = (
  drawerTarget: DrawerTarget | undefined,
  root: {name: string; params?: object} | undefined,
): boolean => {
  if (!drawerTarget || !root || drawerTarget.name !== root.name) {
    return false;
  }
  const wanted = (drawerTarget.params ?? {}) as Record<string, unknown>;
  const actual = (root.params ?? {}) as Record<string, unknown>;
  return Object.keys(wanted).every(key => wanted[key] === actual[key]);
};
