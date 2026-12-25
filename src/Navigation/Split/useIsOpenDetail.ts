import {useNavigationState} from '@react-navigation/native';

import {countListRoutes} from '#src/Navigation/Split/PaneModel';
import {useIsListRoute, usePane} from '#src/Navigation/Split/Panes';

/**
 * For a row in the list pane: whether the screen open beside it is one of `screens` with the ID `id` in its param
 * `param`, so the row it was opened from can be highlighted. It asks about the first screen of the detail pane, not the
 * last: the row of a chat stays highlighted while the chat's details are open on top of it. False in the detail pane, in
 * one pane, and while nothing is open. IDs match in any letter case, since a link can carry one in lowercase and the
 * server sends them in uppercase.
 */
export const useIsOpenDetail = (screens: readonly string[], param: string, id: string): boolean => {
  const pane = usePane();
  const isList = useIsListRoute();
  return useNavigationState(state => {
    if (pane !== 'list') {
      return false;
    }
    const open = state.routes[countListRoutes(state.routes, isList)];
    if (!open || !screens.includes(open.name)) {
      return false;
    }
    const value = (open.params as Record<string, unknown> | undefined)?.[param];
    return typeof value === 'string' && value.toLowerCase() === id.toLowerCase();
  });
};
