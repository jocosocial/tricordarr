import {findFocusedRoute, getStateFromPath} from '@react-navigation/native';

import {navigationLinking} from '#src/Libraries/Linking';
import {stripLinkAccount} from '#src/Libraries/Notifications/AccountLink';
import {pushableRoutes} from '#src/Libraries/RouteDefinitions';
import {APP_ONLY_PARAM_NAMES} from '#src/Navigation/RouteParams/CommonRouteParams';

/** The screen an in-app link opens, and the params to open it with. */
export interface ResolvedInAppLink {
  screen: string;
  params?: object;
  /** Whether the screen is one of the common screens that can be pushed from any stack. */
  pushable: boolean;
}

/** A query key as the matcher reads it: percent-decoded, with `+` as a space. */
const decodeQueryKey = (raw: string): string => {
  try {
    return decodeURIComponent(raw.replace(/\+/g, ' '));
  } catch {
    return raw;
  }
};

/**
 * Remove the query params only the app may set (`APP_ONLY_PARAM_NAMES`: `asPrivilegedUser`, `intent`) from a link or
 * path, leaving the rest of the query and any fragment in place. For links that arrive from outside the app or that
 * a user wrote into content; paths the app builds itself (`AppPaths`) are not passed through it.
 */
export const stripAppOnlyParams = (url: string): string => {
  const queryStart = url.indexOf('?');
  if (queryStart < 0) {
    return url;
  }
  const fragmentStart = url.indexOf('#', queryStart);
  const queryEnd = fragmentStart < 0 ? url.length : fragmentStart;
  const kept = url
    .slice(queryStart + 1, queryEnd)
    .split('&')
    .filter(pair => pair !== '' && !APP_ONLY_PARAM_NAMES.includes(decodeQueryKey(pair.split('=')[0])));
  return `${url.slice(0, queryStart)}${kept.length > 0 ? `?${kept.join('&')}` : ''}${url.slice(queryEnd)}`;
};

/**
 * A link from outside the app (a system deep link, a universal link, a tapped notification) as the matcher should read
 * it: without the account marker, which picks the session, and without the params only the app may set.
 */
export const externalLinkPath = (url: string): string => stripAppOnlyParams(stripLinkAccount(url));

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
