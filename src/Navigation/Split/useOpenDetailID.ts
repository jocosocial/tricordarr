import {useNavigationState} from '@react-navigation/native';

import {countListRoutes} from '#src/Navigation/Split/PaneModel';
import {useIsListRoute, usePane} from '#src/Navigation/Split/Panes';

/**
 * For a screen in the `list` pane: the ID of what is open beside it, so the row or card it was opened from can be marked.
 * `params` names the screens to look for and the param of each that holds the ID. It asks about the first screen of the
 * detail pane, not the last: a chat's row stays marked while the chat's details are open on top of it. Undefined in the
 * detail pane, in one pane, and while nothing is open.
 *
 * The ID is in lowercase, because a link can carry one in any letter case. Lowercase the other side to compare.
 */
export const useOpenDetailID = (params: Readonly<Record<string, string>>): string | undefined => {
  const pane = usePane();
  const isList = useIsListRoute();
  return useNavigationState(state => {
    if (pane !== 'list') {
      return undefined;
    }
    const open = state.routes[countListRoutes(state.routes, isList)];
    if (!open || !(open.name in params)) {
      return undefined;
    }
    const value = (open.params as Record<string, unknown> | undefined)?.[params[open.name]];
    return typeof value === 'string' ? value.toLowerCase() : undefined;
  });
};
