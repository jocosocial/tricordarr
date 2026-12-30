import {findFocusedRoute, getStateFromPath} from '@react-navigation/native';

import {navigationLinking} from '#src/Libraries/Linking';
import {stripLinkAccount} from '#src/Libraries/Notifications/AccountLink';
import {isInternalScreen, pushableRoutes} from '#src/Libraries/RouteDefinitions';
import {APP_ONLY_PARAM_NAMES} from '#src/Navigation/RouteParams/CommonRouteParams';

/** The screen an in-app link opens, and the params to open it with. */
export interface ResolvedInAppLink {
  screen: string;
  params?: object;
  /** Whether the screen is one of the common screens that can be pushed from any stack. */
  pushable: boolean;
  /** Whether the screen's path is for the app's own use, which no link from outside or from content may open. */
  internal: boolean;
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

/** The path of the seamail list filtered to unread private events. */
const UNREAD_PRIVATE_EVENTS_PATH = 'seamail?onlyNew=true&chatCategory=privateEvent';

/**
 * Point a link whose list has moved at where it is now. Unread private events are listed by Seamail, but the web UI
 * still sends `privateevent/list`, and `events?onlyNew=true` may be saved in an old notification or post. Every other
 * path comes back unchanged.
 */
export const redirectMovedLink = (url: string): string => {
  const [beforeFragment] = url.split('#');
  const [path, query = ''] = beforeFragment.split('?');
  const pairs = query.split('&').map(pair => pair.split('='));
  const route = path.replace(/^\/+|\/+$/g, '');
  const onlyNew = pairs.some(([key, value]) => decodeQueryKey(key).toLowerCase() === 'onlynew' && value === 'true');
  if (route !== 'privateevent/list' && !(route === 'events' && onlyNew)) {
    return url;
  }
  const noDrawer = pairs.some(([key, value]) => key === 'noDrawer' && value === 'true');
  return `${path.startsWith('/') ? '/' : ''}${UNREAD_PRIVATE_EVENTS_PATH}${noDrawer ? '&noDrawer=true' : ''}`;
};

/**
 * A link from outside the app (a system deep link, a universal link, a tapped notification) as the matcher should read
 * it: without the account marker, which picks the session, and without the params only the app may set.
 */
export const externalLinkPath = (url: string): string => redirectMovedLink(stripAppOnlyParams(stripLinkAccount(url)));

/**
 * Resolve an in-app link path with React Navigation's own matcher and the app's linking config, so it
 * can never disagree with how the same link is handled when it arrives from outside the app. Params,
 * query params included, come out parsed by that config. Returns the focused screen and its params,
 * or undefined if the path matches no route.
 *
 * @param path - The path portion of the link without a scheme, e.g. `lfg/joined` or `seamail?onlyNew=true`
 */
export const resolveInAppLink = (path: string): ResolvedInAppLink | undefined => {
  const state = getStateFromPath(redirectMovedLink(stripLinkAccount(path)), navigationLinking.config);
  const route = state ? findFocusedRoute(state) : undefined;
  if (!route) {
    return undefined;
  }
  return {
    screen: route.name,
    params: route.params && Object.keys(route.params).length > 0 ? route.params : undefined,
    pushable: pushableRoutes.some(r => r.screen === route.name),
    internal: isInternalScreen(route.name),
  };
};

/**
 * The navigation state a link from outside the app opens (`externalLinkPath` applied), or undefined if it opens
 * nothing: a path that matches no route, or one that resolves to a screen whose path is internal to the app. This is
 * the `getStateFromPath` of the linking config, so every system link, universal link and tapped notification goes
 * through it.
 *
 * @param path The URL path of the incoming link.
 * @param options The options React Navigation passes to `getStateFromPath`: the linking config.
 */
export const getExternalLinkState = (
  path: string,
  options: Parameters<typeof getStateFromPath>[1] = navigationLinking.config,
): ReturnType<typeof getStateFromPath> => {
  const state = getStateFromPath(externalLinkPath(path), options);
  const route = state ? findFocusedRoute(state) : undefined;
  return route && isInternalScreen(route.name) ? undefined : state;
};
