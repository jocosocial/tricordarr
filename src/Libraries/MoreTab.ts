import {isDrawerDestinationRoute} from '#src/Libraries/Drawer/DrawerSections';
import {MainStackComponents} from '#src/Navigation/Stacks/Main/MainStackComponents';
import {RootStackComponents} from '#src/Navigation/Stacks/Root/RootStackComponents';
import {BottomTabComponents} from '#src/Navigation/Tabs/Bottom/BottomTabComponents';

/**
 * The hidden More tab (Layout.md 7.4): one tab hosting a stack over the drawer destinations, so the rail can give
 * them real active state. Pure helpers for finding which destination it shows and sending deep links to it. Opening a
 * destination is `openMoreDestination` in NavigationRef.
 */

/** The parts of a navigation state these helpers read and rewrite. */
export interface LinkStateLike {
  index?: number;
  routes: LinkRouteLike[];
  [key: string]: unknown;
}

export interface LinkRouteLike {
  name: string;
  params?: object;
  state?: LinkStateLike;
  [key: string]: unknown;
}

/**
 * The root screen the More tab shows: the first route of its stack. The rail highlights the destination this maps to.
 * A More tab that has not mounted its stack yet still carries the route in its params (`state` from
 * openMoreDestination, `screen` from a deep link).
 */
export const getMoreRootRouteName = (moreRoute: LinkRouteLike | undefined): string | undefined => {
  if (!moreRoute) {
    return undefined;
  }
  const fromState = moreRoute.state?.routes?.[0]?.name;
  if (fromState) {
    return fromState;
  }
  const params = moreRoute.params as {state?: LinkStateLike; screen?: string} | undefined;
  return params?.state?.routes?.[0]?.name ?? params?.screen;
};

/**
 * Rewrite a deep link's navigation state so a drawer destination lands in the More tab instead of Today's stack, on
 * rail chrome. The destination's routes after the injected `MainScreen` initial route move across. Anything that is
 * not a drawer destination root (a user profile, a thread) is returned untouched, as is any state of another shape.
 */
export const moveDestinationLinkToMoreTab = <T extends LinkStateLike | undefined>(state: T): T => {
  const rootRoute = state?.routes?.find(route => route.name === RootStackComponents.rootContentScreen);
  const tabState = rootRoute?.state;
  const homeRoute = tabState?.routes?.length === 1 ? tabState.routes[0] : undefined;
  if (!state || !rootRoute || !tabState || homeRoute?.name !== BottomTabComponents.homeTab || !homeRoute.state) {
    return state;
  }
  const destinationRoutes = homeRoute.state.routes.filter(route => route.name !== MainStackComponents.mainScreen);
  if (destinationRoutes.length === 0 || !isDrawerDestinationRoute(destinationRoutes[0].name)) {
    return state;
  }
  const moreRoute: LinkRouteLike = {
    ...homeRoute,
    name: BottomTabComponents.moreTab,
    state: {...homeRoute.state, index: destinationRoutes.length - 1, routes: destinationRoutes},
  };
  const nextTabState: LinkStateLike = {...tabState, index: 0, routes: [moreRoute]};
  const nextRootRoute: LinkRouteLike = {...rootRoute, state: nextTabState};
  return {...state, routes: state.routes.map(route => (route === rootRoute ? nextRootRoute : route))};
};
