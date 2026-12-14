import {CommonActions, createNavigationContainerRef, StackActions} from '@react-navigation/native';

import {createLogger} from '#src/Libraries/Logger';
import type {RootStackParamList} from '#src/Navigation/Stacks/Root/RootStackComponents';

const logger = createLogger('NavigationRef.ts');

/**
 * Global navigation ref attached to NavigationContainer.
 *
 * Use this (and the helpers below) from code that is not inside a nested
 * stack: LinkingProvider, CallProvider, NotificationDataListener, and
 * cross-tab param updates (useScrollToTopIntent).
 * useNavigation / useCommonStack in Paper portals talk to the root stack.
 * Screens, headers, and Alert.alert callbacks in those parents should use
 * stack hooks instead. See docs/Navigation.md.
 *
 * https://reactnavigation.org/docs/navigating-without-navigation-prop/
 */
export const navigationRef = createNavigationContainerRef<RootStackParamList>();

interface WalkableRoute {
  name: string;
  key?: string;
  params?: object;
  state?: WalkableState;
}

interface WalkableState {
  key?: string;
  index?: number;
  routeNames?: string[];
  routes?: WalkableRoute[];
}

/** A navigator state that has rendered, so it knows its screens: what `navigation.getState()` returns. */
export interface WalkableStackState {
  index: number;
  routeNames: readonly string[];
  routes: readonly {name: string; params?: object}[];
}

type RootState = ReturnType<typeof navigationRef.getRootState>;

let stashedState: RootState | undefined;

/**
 * Remember the current navigation state so the next RootStackNavigator mount can restore it.
 * A session switch remounts the root navigator (see SessionBoundaryProvider), which resets navigation; a
 * flow that switches mid-stack calls this first to keep its place.
 */
export const stashNavigationState = (): void => {
  stashedState = navigationRef.isReady() ? navigationRef.getRootState() : undefined;
};

/**
 * Take (and clear) the state saved by stashNavigationState.
 */
export const consumeStashedNavigationState = (): RootState | undefined => {
  const state = stashedState;
  stashedState = undefined;
  return state;
};

/**
 * Check if navigation is ready.
 */
export const isNavigationReady = (): boolean => {
  return navigationRef.isReady();
};

/**
 * Navigate to a screen. Uses navigate() which won't add duplicate screens.
 */
export const navigate = (name: string, params?: object): void => {
  if (navigationRef.isReady()) {
    // @ts-ignore - we're using dynamic screen names
    navigationRef.navigate(name, params);
  } else {
    logger.warn('Navigation not ready, cannot navigate to', name);
  }
};

/**
 * Push a screen onto the stack. This always adds a new screen.
 */
export const push = (name: string, params?: object): void => {
  if (navigationRef.isReady()) {
    navigationRef.dispatch(StackActions.push(name, params));
  } else {
    logger.warn('Navigation not ready, cannot push', name);
  }
};

/**
 * Walk the nested navigation tree (root state) and return the first route
 * whose predicate returns true. Used to locate screens that are not in the
 * current navigator's direct `routes` array (other tabs, nested stacks).
 * Returns undefined if navigation is not ready or no route matches.
 *
 * @param predicate Called with each route in depth-first order.
 */
export const findRoute = (predicate: (route: WalkableRoute) => boolean): WalkableRoute | undefined => {
  if (!navigationRef.isReady()) {
    return undefined;
  }
  return findRouteInState(navigationRef.getRootState(), predicate);
};

/**
 * Dispatch setParams to a route identified by its React Navigation `key`,
 * anywhere in the nested tree. Used by useScrollToTopIntent so a caller can
 * update a list screen in another tab. No-op (with a warning) if navigation
 * is not ready; the caller is responsible for resolving `routeKey` first.
 *
 * The action is targeted at the navigator that holds the route. React Navigation 7
 * offers an action to child navigators only when it names a `target`; without one it
 * only bubbles up from the focused navigator, so a route in another tab's stack is
 * never reached and the dispatch logs "was not handled by any navigator".
 *
 * @param routeKey `route.key` from {@link findRoute} or getState().
 * @param params Params to merge onto that route (e.g. `{scrollToTopIntent}`).
 */
export const setParamsOnRoute = (routeKey: string, params: object): void => {
  if (!navigationRef.isReady()) {
    logger.warn('Navigation not ready, cannot setParamsOnRoute');
    return;
  }
  const target = findNavigatorKeyOfRoute(navigationRef.getRootState(), routeKey);
  navigationRef.dispatch({
    ...CommonActions.setParams(params),
    source: routeKey,
    ...(target ? {target} : {}),
  });
};

/**
 * Key of the navigator whose state directly holds the route with `routeKey`, searching the nested tree.
 */
const findNavigatorKeyOfRoute = (state: WalkableState | undefined, routeKey: string): string | undefined => {
  if (!state?.routes) {
    return undefined;
  }
  for (const route of state.routes) {
    if (route.key === routeKey) {
      return state.key;
    }
    const nested = findNavigatorKeyOfRoute(route.state, routeKey);
    if (nested) {
      return nested;
    }
  }
  return undefined;
};

/**
 * Depth-first search of a walkable navigation state for the first matching route.
 */
const findRouteInState = (
  state: WalkableState | undefined,
  predicate: (route: WalkableRoute) => boolean,
): WalkableRoute | undefined => {
  if (!state?.routes) {
    return undefined;
  }
  for (const route of state.routes) {
    if (predicate(route)) {
      return route;
    }
    const nested = findRouteInState(route.state, predicate);
    if (nested) {
      return nested;
    }
  }
  return undefined;
};

/**
 * The state of the navigator the user is looking at, the deepest one that has rendered: the stack of the focused tab
 * (or of the root, over the tabs). It is what `navigation.getState()` returns from a screen in that stack, for code
 * that has no screen's `navigation`. Undefined while navigation is not ready.
 */
export const getFocusedNavigatorState = (): WalkableStackState | undefined => {
  if (!navigationRef.isReady()) {
    return undefined;
  }
  let state: WalkableStackState | undefined;
  let current: WalkableState | undefined = navigationRef.getRootState();
  while (current) {
    if (current.routeNames) {
      state = current as WalkableStackState;
    }
    current = current.routes?.[current.index ?? current.routes.length - 1]?.state;
  }
  return state;
};
