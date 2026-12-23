import {useNavigation} from '@react-navigation/native';
import {useCallback} from 'react';

import {useOpenDestination} from '#src/Hooks/UI/useOpenDestination';
import {executePathPlan, type OpenPathOptions, type PathNavigator, planPath} from '#src/Libraries/OpenPath';

/**
 * Returns a function that opens an in-app path (`AppPaths.forumThread(id)`) from a component, the one way to navigate
 * to a screen. It resolves the path with the linking config and then does what a call site did on its own before: a
 * screen of the current stack is pushed on it (or replaces the current screen, or pops back to it, per
 * `options.mode`); a drawer destination's root opens its tab with `useOpenDestination`'s rules; a main tab's root
 * focuses the tab; any other screen navigates as a link does. Returns whether anything could be opened.
 *
 * Like `useNavigation`, it reads the nearest navigator, so a menu in a Paper portal needs the `MenuContextBridge`
 * (docs/conventions/navigation/navigation.md). Code outside any stack uses `openPath` (`src/Libraries/OpenPath.ts`).
 */
export const useOpenPath = () => {
  const navigation = useNavigation();
  const openDestination = useOpenDestination();

  return useCallback(
    (path: string, options: OpenPathOptions = {}): boolean => {
      const navigator: PathNavigator = {
        dispatch: action => navigation.dispatch(action),
        getState: () => navigation.getState(),
      };
      return executePathPlan(planPath(path, navigator.getState()?.routeNames, options), path, options, {
        navigator,
        openDestination,
      });
    },
    [navigation, openDestination],
  );
};
