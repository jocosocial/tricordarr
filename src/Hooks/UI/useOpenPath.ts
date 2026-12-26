import {CommonActions, useNavigation} from '@react-navigation/native';
import {useCallback} from 'react';

import {useOpenDestination} from '#src/Hooks/UI/useOpenDestination';
import {executePathPlan, type OpenPathOptions, type PathNavigator, planPath} from '#src/Libraries/OpenPath';
import {openFromListPane, openMainFromSidePane} from '#src/Navigation/Split/PaneModel';
import {isMainRoute, useIsListRoute, usePane} from '#src/Navigation/Split/Panes';

/**
 * Returns a function that opens an in-app path (`AppPaths.forumThread(id)`) from a component, the one way to navigate
 * to a screen. It resolves the path with the linking config and then does what a call site did on its own before: a
 * screen of the current stack is pushed on it (or replaces the current screen, or pops back to it, per
 * `options.mode`); a drawer destination's root opens its tab with `useOpenDestination`'s rules; a main tab's root
 * focuses the tab; any other screen navigates as a link does. Returns whether anything could be opened.
 *
 * Like `useNavigation`, it reads the nearest navigator, so a menu in a Paper portal needs the `MenuContextBridge`
 * (docs/conventions/navigation/navigation.md). Code outside any stack uses `openPath` (`src/Libraries/OpenPath.ts`).
 *
 * In the list pane of a split view, a pushed screen is not stacked on the history: it replaces everything in the detail
 * pane (`openFromListPane`), so a tap on a row never piles details up and a tap on a category closes the open thread.
 * In the side pane of a schedule-like stack, a main screen (`pane: 'main'`) opens in the main pane beside it instead
 * (`openMainFromSidePane`), so an event's room shows as the grid with the event still open.
 */
export const useOpenPath = () => {
  const navigation = useNavigation();
  const openDestination = useOpenDestination();
  const pane = usePane();
  const isList = useIsListRoute();

  return useCallback(
    (path: string, options: OpenPathOptions = {}): boolean => {
      const navigator: PathNavigator = {
        dispatch: action => navigation.dispatch(action),
        getState: () => navigation.getState(),
      };
      const plan = planPath(path, navigator.getState()?.routeNames, options);
      if (pane === 'list' && plan.kind === 'stack' && (options.mode ?? 'push') === 'push') {
        const route = {name: plan.screen, params: plan.params};
        navigation.dispatch(state => {
          const routes = openFromListPane(state.routes, route as (typeof state.routes)[number], isList);
          return CommonActions.reset({...state, routes, index: routes.length - 1});
        });
        return true;
      }
      // In a stack with a narrow list pane, a main screen is a detail like any other (`isList` says no).
      const opensInMain = pane === 'detail' && plan.kind === 'stack' && isMainRoute(plan.screen) && isList(plan.screen);
      if (opensInMain && (options.mode ?? 'push') === 'push') {
        const route = {name: plan.screen, params: plan.params};
        navigation.dispatch(state => {
          const routes = openMainFromSidePane(state.routes, route as (typeof state.routes)[number], isList);
          return CommonActions.reset({...state, routes, index: routes.length - 1});
        });
        return true;
      }
      return executePathPlan(plan, path, options, {navigator, openDestination});
    },
    [isList, navigation, openDestination, pane],
  );
};
