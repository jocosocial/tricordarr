import {CommonActions, StackActions} from '@react-navigation/native';
import {useCallback} from 'react';

import {useTabBarPropsRef} from '#src/Context/Contexts/TabBarPropsContext';
import {
  type DestinationKey,
  getDestinationTabName,
  getDestinationTabStatus,
  getDestinationTapAction,
} from '#src/Libraries/Drawer/Destinations';
import {createLogger} from '#src/Libraries/Logger';
import {emitTabPress, navigateToDestinationTab} from '#src/Libraries/Navigation';
import {requestScrollToTopOfRoute} from '#src/Libraries/ScrollToTop';

const logger = createLogger('useOpenDestination.ts');

/**
 * Returns a function that opens a drawer destination in its hidden tab (Layout.md section 7.2), on every chrome, with
 * tab semantics: it switches to the tab with whatever the user left there, and pressing the destination that is already
 * focused pops it to its root, or at the root asks the screen to scroll to top (a screen that does not listen
 * for it ignores it). It emits `tabPress` first, so a screen that guards tab presses (useBlockTabPress) still can.
 * Before the tab navigator has published its props it switches through the navigation container instead. Returns false
 * only when there is nothing to navigate yet. The function keeps one identity: it reads the tab navigator's props
 * from a ref when called, so callers do not re-render on a tab change.
 */
export const useOpenDestination = () => {
  const tabBarPropsRef = useTabBarPropsRef();

  return useCallback(
    (key: DestinationKey): boolean => {
      const tabBarProps = tabBarPropsRef.current;
      if (!tabBarProps) {
        return navigateToDestinationTab(key);
      }
      const {navigation, state} = tabBarProps;
      const status = getDestinationTabStatus(state, key);
      if (!status.routeKey) {
        logger.warn('The tab navigator has no tab for destination', key);
        return false;
      }
      if (!emitTabPress(navigation, status.routeKey)) {
        return true;
      }
      switch (getDestinationTapAction(status)) {
        case 'scrollToTop':
          if (status.rootKey) {
            requestScrollToTopOfRoute(status.rootKey);
          }
          return true;
        case 'popToTop':
          navigation.dispatch({...StackActions.popToTop(), target: status.stackKey});
          return true;
        case 'navigate':
          navigation.dispatch({...CommonActions.navigate(getDestinationTabName(key)), target: state.key});
          return true;
      }
    },
    [tabBarPropsRef],
  );
};
