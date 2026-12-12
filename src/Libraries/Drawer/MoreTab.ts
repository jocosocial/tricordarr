import {type DrawerTarget, drawerTargetMatchesRoot} from '#src/Libraries/Drawer/DrawerTargets';
import {isStackAtRoot} from '#src/Libraries/Layout/NavRail';
import {BottomTabComponents} from '#src/Navigation/Tabs/Bottom/BottomTabComponents';

/**
 * Pure rules for the hidden More tab (Layout.md section 7.4): reading which drawer destination it shows, and what
 * pressing a drawer row does. The React Navigation plumbing is `useOpenMoreTarget`.
 */

interface StackStateLike {
  key?: string;
  index?: number;
  routes: {key?: string; name: string; params?: object}[];
}

/** The parts of a tab navigator's state these helpers read. The More route's nested state exists once its stack mounts. */
export interface TabStateLike {
  index: number;
  routes: {
    key: string;
    name: string;
    params?: object;
    state?: StackStateLike;
  }[];
}

/** What the tab navigator says about the More tab. */
export interface MoreTabStatus {
  /** The More route's key, which tab press events and the More stack are addressed by. Absent if there is no More tab. */
  routeKey?: string;
  /** The More stack's state key, once the stack has mounted. Needed to reset or pop it. */
  stackKey?: string;
  /** The More tab is the focused tab. */
  focused: boolean;
  /** The destination at the root of the More stack, if one has been opened. */
  root?: DrawerTarget;
  /** The route key of that root, once the stack has mounted. */
  rootKey?: string;
  /** The More stack is on its root screen. True for a stack that has not mounted. */
  atRoot: boolean;
}

/**
 * The More tab's status from the tab navigator's state. The root destination is the first route of the More stack. A
 * More tab that has not mounted its stack yet carries the route it is about to open in its params (`screen`,
 * `params`), which counts.
 */
export const getMoreTabStatus = (tabState: TabStateLike | undefined): MoreTabStatus => {
  const moreRoute = tabState?.routes.find(route => route.name === BottomTabComponents.moreTab);
  if (!tabState || !moreRoute) {
    return {focused: false, atRoot: true};
  }
  const focused = tabState.routes[tabState.index]?.key === moreRoute.key;
  const stackState = moreRoute.state;
  const rootRoute = stackState?.routes[0];
  const pending = moreRoute.params as {screen?: string; params?: object} | undefined;
  const root: DrawerTarget | undefined = rootRoute
    ? {name: rootRoute.name as DrawerTarget['name'], params: rootRoute.params}
    : pending?.screen
      ? {name: pending.screen as DrawerTarget['name'], params: pending.params}
      : undefined;
  return {
    routeKey: moreRoute.key,
    stackKey: stackState?.key,
    focused,
    root,
    rootKey: rootRoute?.key,
    atRoot: isStackAtRoot(stackState),
  };
};

export type MoreTapAction = 'open' | 'scrollToTop' | 'popToTop';

/**
 * What pressing a destination's row does, with tab semantics (`getRailTapAction`) when the destination is already the
 * More stack's root and the More tab is focused: at the root it asks the screen to scroll to top, deeper it pops to the
 * root. Any other press opens the destination, resetting the More stack to exactly that screen.
 */
export const getMoreTapAction = (status: MoreTabStatus, pressed: DrawerTarget): MoreTapAction => {
  if (!status.focused || !drawerTargetMatchesRoot(pressed, status.root)) {
    return 'open';
  }
  return status.atRoot ? 'scrollToTop' : 'popToTop';
};

/**
 * Where to send a user who is on the More tab when the chrome flips to the bottom bar (Split View, rotation), where the
 * More tab has no button and nothing would highlight: the destination at its root, which the caller pushes onto Today's
 * stack. Undefined when the More tab is not focused, or has no root.
 */
export const getMoreFlipTarget = (tabState: TabStateLike | undefined): DrawerTarget | undefined => {
  const status = getMoreTabStatus(tabState);
  return status.focused ? status.root : undefined;
};
