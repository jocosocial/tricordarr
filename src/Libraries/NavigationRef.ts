import {createNavigationContainerRef} from '@react-navigation/native';

import type {RootStackParamList} from '#src/Navigation/Stacks/Root/RootStackComponents';

/**
 * Global navigation ref attached to NavigationContainer.
 *
 * Navigation plumbing only (`OpenPath.ts`, `Navigation.ts`, the root navigator): nothing opens a screen by name through
 * it. Code outside a stack opens a screen with `openPath` (`OpenPath.ts`). See docs/conventions/navigation/navigation.md.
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
  key?: string;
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
