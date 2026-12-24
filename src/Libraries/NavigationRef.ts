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

let isRootNavigatorMounted = false;
const readyCallbacks = new Set<() => void>();

/**
 * Report that the root navigator has mounted, which runs everything waiting in `whenNavigationReady`. For
 * RootStackNavigator only.
 *
 * @returns Function that reports it unmounted.
 */
export const markNavigationReady = (): (() => void) => {
  isRootNavigatorMounted = true;
  const callbacks = [...readyCallbacks];
  readyCallbacks.clear();
  callbacks.forEach(callback => callback());
  return () => {
    isRootNavigatorMounted = false;
  };
};

/**
 * Run `callback` once the root navigator can be navigated: now if it is mounted, else as soon as it is. A session switch
 * remounts the root navigator inside a container that stays, so the container's own `ready` event, which fires once per
 * container, does not report the second mount.
 *
 * @returns Function that stops waiting. Call it when the effect that started waiting is cleaned up.
 */
export const whenNavigationReady = (callback: () => void): (() => void) => {
  if (isRootNavigatorMounted) {
    callback();
    return () => {};
  }
  readyCallbacks.add(callback);
  return () => {
    readyCallbacks.delete(callback);
  };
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
