import {useNavigationState} from '@react-navigation/native';

import {countListRoutes} from '#src/Navigation/Split/PaneModel';
import {isListRoute, usePane} from '#src/Navigation/Split/Panes';

/**
 * For a row in the list pane: the string param `param` of the screen open beside it, if that screen is one of `screens`,
 * so the row it was opened from can be highlighted. It is the first screen of the detail pane, not the last: the row of a
 * chat stays highlighted while the chat's details are open on top of it. Undefined in the detail pane, in one pane, and
 * while nothing is open.
 */
export const useOpenDetailParam = (screens: readonly string[], param: string): string | undefined => {
  const pane = usePane();
  return useNavigationState(state => {
    if (pane !== 'list') {
      return undefined;
    }
    const open = state.routes[countListRoutes(state.routes, isListRoute)];
    if (!open || !screens.includes(open.name)) {
      return undefined;
    }
    const value = (open.params as Record<string, unknown> | undefined)?.[param];
    return typeof value === 'string' ? value : undefined;
  });
};
