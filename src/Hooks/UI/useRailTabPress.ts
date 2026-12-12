import type {BottomTabBarProps} from '@react-navigation/bottom-tabs';
import {CommonActions, StackActions} from '@react-navigation/native';
import {useCallback} from 'react';

import {TAB_ROOT_SCREENS, type TabBarItem} from '#src/Components/Navigation/TabBarItems';
import {useScrollToTopIntent} from '#src/Hooks/List/useScrollToTopIntent';
import {getRailTapAction, isStackAtRoot} from '#src/Libraries/Layout/NavRail';

/**
 * Returns the press handler for a rail tab, with tab semantics: already focused at its root scrolls to the top,
 * focused but deep pops that tab's stack to its root, otherwise it switches to the tab. It emits `tabPress` first so
 * a screen that guards tab presses (useBlockTabPress) still can.
 */
export const useRailTabPress = ({navigation, state}: Pick<BottomTabBarProps, 'navigation' | 'state'>) => {
  const dispatchScrollToTop = useScrollToTopIntent();

  return useCallback(
    (item: TabBarItem) => {
      const {route} = item;
      const event = navigation.emit({type: 'tabPress', target: route.key, canPreventDefault: true});
      if (event.defaultPrevented) {
        return;
      }
      const action = getRailTapAction({isFocused: item.focused, isAtRoot: isStackAtRoot(route.state)});
      if (action === 'scrollToTop') {
        const rootScreen = TAB_ROOT_SCREENS[route.name];
        if (rootScreen) {
          dispatchScrollToTop(rootScreen);
        }
      } else if (action === 'popToTop') {
        navigation.dispatch({...StackActions.popToTop(), target: route.state?.key});
      } else {
        navigation.dispatch({...CommonActions.navigate(route.name, route.params), target: state.key});
      }
    },
    [navigation, state.key, dispatchScrollToTop],
  );
};
