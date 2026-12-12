import type {BottomTabBarProps} from '@react-navigation/bottom-tabs';
import {CommonActions, StackActions} from '@react-navigation/native';
import {useEffect} from 'react';

import {useNavChrome} from '#src/Hooks/Layout/useNavChrome';
import {getMoreFlipTarget, type TabStateLike} from '#src/Libraries/Drawer/MoreTab';
import {navChromeUsesMoreTab} from '#src/Libraries/Layout/ShellLayout';
import {BottomTabComponents} from '#src/Navigation/Tabs/Bottom/BottomTabComponents';

/**
 * The chrome can flip to the bottom bar at runtime (Split View, rotation) while the hidden More tab is focused. The bar
 * has no button for it, so nothing would be highlighted and there would be no way to tell where you are. This moves the
 * user to Today with the destination at the More stack's root pushed on top, so the screen they were on stays in front
 * (a Back button, and Today highlighted below it) and anything deeper in the More stack is dropped. Rendered by the tab
 * bar, which sees both the chrome and the tab navigator's state (Layout.md section 7.4).
 */
export const useLeaveMoreTabOnBottomBar = ({navigation, state}: Pick<BottomTabBarProps, 'navigation' | 'state'>) => {
  const navChrome = useNavChrome();

  useEffect(() => {
    if (navChromeUsesMoreTab(navChrome)) {
      return;
    }
    const target = getMoreFlipTarget(state as TabStateLike);
    if (!target) {
      return;
    }
    const homeRoute = state.routes.find(route => route.name === BottomTabComponents.homeTab);
    if (homeRoute?.state?.key) {
      navigation.dispatch({...StackActions.push(target.name, target.params), target: homeRoute.state.key});
      navigation.dispatch({...CommonActions.navigate(BottomTabComponents.homeTab), target: state.key});
    } else {
      navigation.dispatch({
        ...CommonActions.navigate(BottomTabComponents.homeTab, {
          screen: target.name,
          params: target.params,
          initial: false,
        }),
        target: state.key,
      });
    }
  }, [navChrome, navigation, state]);
};
