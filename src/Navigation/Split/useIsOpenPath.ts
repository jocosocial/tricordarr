import {useNavigationState} from '@react-navigation/native';
import {useMemo} from 'react';

import {type ResolvedInAppLink, resolveInAppLink} from '#src/Libraries/InAppLink';
import {getPathPattern} from '#src/Libraries/RouteDefinitions';
import {countListRoutes} from '#src/Navigation/Split/PaneModel';
import {useIsListRoute, usePane} from '#src/Navigation/Split/Panes';

/** The part of a route `isRouteOfLink` reads. */
interface OpenRoute {
  name: string;
  params?: object;
}

/**
 * Whether `route` is the screen that `link` opens: the same screen with the same path params, in any letter case. Query
 * params are not compared, so a help topic opened in another mode is still that topic.
 */
export const isRouteOfLink = (route: OpenRoute | undefined, link: ResolvedInAppLink | undefined): boolean => {
  if (!route || !link || route.name !== link.screen) {
    return false;
  }
  const names = [...(getPathPattern(link.screen) ?? '').matchAll(/:(\w+)/g)].map(match => match[1]);
  const have = route.params as Record<string, unknown> | undefined;
  const wanted = link.params as Record<string, unknown> | undefined;
  return names.every(name => String(have?.[name]).toLowerCase() === String(wanted?.[name]).toLowerCase());
};

/**
 * For a row in the list pane that opens `path`: whether the screen first in the detail pane is the one the path opens,
 * so the row can be highlighted. Like `useIsOpenDetail`, but for a row that knows only its path, such as a menu of
 * pages. False in the detail pane, in one pane, while nothing is open, and without a path.
 */
export const useIsOpenPath = (path: string | undefined): boolean => {
  const pane = usePane();
  const isList = useIsListRoute();
  const link = useMemo(() => (pane === 'list' && path ? resolveInAppLink(path) : undefined), [pane, path]);
  return useNavigationState(state =>
    link ? isRouteOfLink(state.routes[countListRoutes(state.routes, isList)], link) : false,
  );
};
