import {CommonActions, StackActions} from '@react-navigation/native';
import {useCallback} from 'react';

import {TAB_ROOT_SCREENS, type TabBarItem} from '#src/Components/Navigation/TabBarItems';
import type {PublishedTabBarProps} from '#src/Context/Contexts/TabBarPropsContext';
import {getRailTapAction, isStackAtRoot} from '#src/Libraries/Layout/NavRail';
import {emitTabPress} from '#src/Libraries/Navigation';
import {requestScrollToTop, requestScrollToTopOfRoute} from '#src/Libraries/ScrollToTop';

/**
 * Returns the press handler for a tab item (a rail tab, or a Main row in the drawer), with tab semantics: already
 * focused at its root scrolls to the top, focused but deep pops that tab's stack to its root, otherwise it switches to
 * the tab. It emits `tabPress` first so a screen that guards tab presses (useBlockTabPress) still can. Does nothing
 * until the tab navigator's props exist (`tabBarProps` undefined).
 */
export const useRailTabPress = (tabBarProps: Pick<PublishedTabBarProps, 'navigation' | 'state'> | undefined) => {
  const navigation = tabBarProps?.navigation;
  const state = tabBarProps?.state;

  return useCallback(
    (item: TabBarItem) => {
      if (!navigation || !state) {
        return;
      }
      const {route} = item;
      if (!emitTabPress(navigation, route.key)) {
        return;
      }
      const action = getRailTapAction({isFocused: item.focused, isAtRoot: isStackAtRoot(route.state)});
      if (action === 'scrollToTop') {
        // The root is asked by its key, so another copy of the same screen deeper in some stack stays put.
        const rootKey = route.state?.routes[0]?.key;
        const rootScreen = TAB_ROOT_SCREENS[route.name];
        if (rootKey) {
          requestScrollToTopOfRoute(rootKey);
        } else if (rootScreen) {
          requestScrollToTop(rootScreen);
        }
      } else if (action === 'popToTop') {
        navigation.dispatch({...StackActions.popToTop(), target: route.state?.key});
      } else {
        navigation.dispatch({...CommonActions.navigate(route.name, route.params), target: state.key});
      }
    },
    [navigation, state],
  );
};
