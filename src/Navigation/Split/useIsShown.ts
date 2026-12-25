import {useIsFocused, useNavigationState, useRoute} from '@react-navigation/native';
import {useContext} from 'react';

import {countListRoutes} from '#src/Navigation/Split/PaneModel';
import {PaneContext, SplitStateContext, useIsListRoute} from '#src/Navigation/Split/Panes';

/**
 * Whether the user can see and use the calling screen. It is `useIsFocused()` everywhere but the list pane of a split
 * view, where the screen is on screen and in use while a detail beside it is the focused route. There it is true for the
 * last screen of the left pane while the tab is the one showing.
 *
 * Use it where `useIsFocused` meant "the user is looking at this" (clearing a selection when the screen is left, pausing
 * work nobody sees). Keep `useIsFocused` where it means "this is the route that has the keyboard and Back" (a chat marking
 * itself read).
 */
export const useIsShown = (): boolean => {
  const isFocused = useIsFocused();
  const pane = useContext(PaneContext);
  const split = useContext(SplitStateContext);
  const isList = useIsListRoute();
  const route = useRoute();
  const isLastOfListPane = useNavigationState(
    state => pane === 'list' && state.routes[countListRoutes(state.routes, isList) - 1]?.key === route.key,
  );
  return isFocused || (isLastOfListPane && !!split?.navigatorFocused);
};
