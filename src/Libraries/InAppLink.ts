import {findFocusedRoute, getStateFromPath} from '@react-navigation/native';

import {navigationLinking} from '#src/Libraries/Linking';
import {stripLinkAccount} from '#src/Libraries/Notifications/AccountLink';
import {pushableRoutes} from '#src/Libraries/RouteDefinitions';

/** The screen an in-app link opens, and the params to open it with. */
export interface ResolvedInAppLink {
  screen: string;
  params?: object;
  /** Whether the screen is one of the common screens that can be pushed from any stack. */
  pushable: boolean;
}

/**
 * Resolve an in-app link path with React Navigation's own matcher and the app's linking config, so it
 * can never disagree with how the same link is handled when it arrives from outside the app. Params,
 * query params included, come out parsed by that config. Returns the focused screen and its params,
 * or undefined if the path matches no route.
 *
 * @param path - The path portion of the link without a scheme, e.g. `lfg/joined` or `seamail?onlyNew=true`
 */
export const resolveInAppLink = (path: string): ResolvedInAppLink | undefined => {
  const state = getStateFromPath(stripLinkAccount(path), navigationLinking.config);
  const route = state ? findFocusedRoute(state) : undefined;
  if (!route) {
    return undefined;
  }
  return {
    screen: route.name,
    params: route.params && Object.keys(route.params).length > 0 ? route.params : undefined,
    pushable: pushableRoutes.some(r => r.screen === route.name),
  };
};
