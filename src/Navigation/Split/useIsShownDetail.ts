import {useNavigationState} from '@react-navigation/native';

import {getShownDetail, routeHasID} from '#src/Navigation/Split/PaneModel';
import {useIsListRoute, usePane} from '#src/Navigation/Split/Panes';

/**
 * For a row in the list pane: whether the user is looking at its item in the detail pane right now. Unlike
 * `useIsOpenDetail`, it is false while another screen covers the item, such as a chat's details over the chat. Use it for
 * what is true only of an item in view, such as having nothing unread, and `useIsOpenDetail` to highlight the row.
 */
export const useIsShownDetail = (screens: readonly string[], param: string, id: string): boolean => {
  const pane = usePane();
  const isList = useIsListRoute();
  return useNavigationState(
    state => pane === 'list' && routeHasID(getShownDetail(state.routes, isList), screens, param, id),
  );
};
