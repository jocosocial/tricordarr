import {type getActionFromState, getStateFromPath} from '@react-navigation/native';

import {
  buildMoreLinkState,
  getDrawerRedirectForRoute,
  getDrawerRedirectForState,
  getMoreLinkStateTarget,
  type LinkStateLike,
} from '#src/Libraries/Drawer/DrawerLinkRedirect';
import type {DrawerTarget} from '#src/Libraries/Drawer/DrawerTargets';
import {getMoreTabStatus, getOpenMoreActions, type TabStateLike} from '#src/Libraries/Drawer/MoreTab';
import {getCurrentNavChrome} from '#src/Libraries/Layout/CurrentNavChrome';
import {createLogger} from '#src/Libraries/Logger';
import {findRoute, navigationRef} from '#src/Libraries/NavigationRef';
import {RootStackComponents} from '#src/Navigation/Stacks/Root/RootStackComponents';

const logger = createLogger('DrawerLinking.ts');

/**
 * Glue between deep links and the hidden More tab (Layout.md section 7.4). Every link, wherever it comes from (a cold
 * start, a link while running, a notification tap, `linkTo`), goes through the NavigationContainer's linking config, so
 * the two hooks below, installed there, are the choke point: `getStateFromPathWithDrawerRedirect` rewrites a resolved
 * state that is exactly a drawer destination into the More tab's state, and `getActionFromStateWithDrawerRedirect`
 * turns that state into the same reset-and-focus the rail does. The in-app link opener, which pushes a route directly,
 * uses `openDrawerTargetFromLink`. The chrome is read when the link is dispatched, not when the config was built.
 */

/** The tab navigator's state, if the tabs have rendered. */
const getTabStateFromRoot = (): (TabStateLike & {key?: string}) | undefined => {
  const content = findRoute(route => route.name === RootStackComponents.rootContentScreen);
  return content?.state as (TabStateLike & {key?: string}) | undefined;
};

/**
 * Open a destination in the More tab through the navigation ref, as the rail does. Returns whether it was handled
 * (false when navigation is not ready).
 */
export const openDrawerTargetFromLink = (target: DrawerTarget): boolean => {
  if (!navigationRef.isReady()) {
    return false;
  }
  const tabState = getTabStateFromRoot();
  for (const action of getOpenMoreActions(getMoreTabStatus(tabState), tabState?.key, target)) {
    navigationRef.dispatch(action);
  }
  return true;
};

/**
 * The More destination an in-app link's resolved route should open, or null to push it as before. For the link opener,
 * which resolves a route itself instead of going through the linking config.
 */
export const getDrawerRedirectForLinkRoute = (screen: string, params: object | undefined): DrawerTarget | null =>
  getDrawerRedirectForRoute(screen, params, getCurrentNavChrome());

/**
 * `getStateFromPath` for the linking config, redirecting a path that is exactly a drawer destination to the More tab on
 * a tablet chrome. A cold start hydrates from the state this returns; a link while running passes it to
 * `getActionFromStateWithDrawerRedirect`. Every other path resolves as before.
 */
export const getStateFromPathWithDrawerRedirect = (
  path: string,
  options: Parameters<typeof getStateFromPath>[1],
): ReturnType<typeof getStateFromPath> => {
  const state = getStateFromPath(path, options);
  const target = getDrawerRedirectForState(state as LinkStateLike | undefined, getCurrentNavChrome());
  if (!target) {
    return state;
  }
  logger.debug('Redirecting link to the More tab', target.name);
  return buildMoreLinkState(target) as ReturnType<typeof getStateFromPath>;
};

/**
 * `getActionFromState` for the linking config. A state `getStateFromPathWithDrawerRedirect` rewrote becomes the rail's
 * open (reset the More stack, focus the tab): all but the last action are dispatched here and the last is returned for
 * React Navigation to dispatch, since it accepts one. Any other state gets the default action.
 */
export const getActionFromStateWithDrawerRedirect = (
  state: Parameters<typeof getActionFromState>[0],
  options: Parameters<typeof getActionFromState>[1],
  defaultGetActionFromState: typeof getActionFromState,
): ReturnType<typeof getActionFromState> => {
  const target = getMoreLinkStateTarget(state as LinkStateLike);
  if (!target) {
    return defaultGetActionFromState(state, options);
  }
  const tabState = getTabStateFromRoot();
  const actions = getOpenMoreActions(getMoreTabStatus(tabState), tabState?.key, target);
  for (const action of actions.slice(0, -1)) {
    navigationRef.dispatch(action);
  }
  return actions[actions.length - 1] as ReturnType<typeof getActionFromState>;
};
