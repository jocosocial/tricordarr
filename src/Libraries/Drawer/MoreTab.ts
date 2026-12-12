import {CommonActions, type NavigationAction} from '@react-navigation/native';

import {type DrawerTarget, drawerTargetMatchesRoot} from '#src/Libraries/Drawer/DrawerTargets';
import {getRailTapAction, isStackAtRoot} from '#src/Libraries/Layout/NavRail';
import {RootStackComponents} from '#src/Navigation/Stacks/Root/RootStackComponents';
import {BottomTabComponents} from '#src/Navigation/Tabs/Bottom/BottomTabComponents';

/**
 * Pure rules for the hidden More tab (Layout.md section 7.2): reading which drawer destination it shows, and what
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
  const action = getRailTapAction({
    isFocused: status.focused && drawerTargetMatchesRoot(pressed, status.root),
    isAtRoot: status.atRoot,
  });
  return action === 'navigate' ? 'open' : action;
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

/**
 * The actions, in dispatch order, that open a destination in the More tab with its stack reset to exactly that screen
 * (no Back to Today). With the stack mounted: reset it while it is still behind the focused tab, so the old screen never
 * shows, then focus the tab. With the tab navigator known but the stack not mounted (tabs are lazy): open the tab with
 * the destination as its only route. With no tab navigator state at all (the tabs have not rendered): address the tab
 * through the root route that hosts them. Shared by the rail press (`useOpenMoreTarget`) and by deep links
 * (`DrawerLinking`).
 *
 * @param status The More tab's status from `getMoreTabStatus`.
 * @param tabStateKey The tab navigator's state key, if it has state.
 * @param target The destination to open.
 */
export const getOpenMoreActions = (
  status: MoreTabStatus,
  tabStateKey: string | undefined,
  target: DrawerTarget,
): NavigationAction[] => {
  const mountOpen = {screen: target.name, params: target.params, initial: true};
  if (!tabStateKey) {
    return [
      CommonActions.navigate(RootStackComponents.rootContentScreen, {
        screen: BottomTabComponents.moreTab,
        params: mountOpen,
      }),
    ];
  }
  if (status.stackKey) {
    return [
      {
        ...CommonActions.reset({index: 0, routes: [{name: target.name, params: target.params}]}),
        target: status.stackKey,
      },
      {...CommonActions.navigate(BottomTabComponents.moreTab), target: tabStateKey},
    ];
  }
  return [{...CommonActions.navigate(BottomTabComponents.moreTab, mountOpen), target: tabStateKey}];
};
