import type {BottomTabBarProps} from '@react-navigation/bottom-tabs';
import React from 'react';

import {AppBottomTabBar} from '#src/Components/Navigation/AppBottomTabBar';
import {AppNavigationRail} from '#src/Components/Navigation/AppNavigationRail';
import {useNavChrome} from '#src/Hooks/Layout/useNavChrome';

/**
 * The tab navigator's custom tab bar: the bottom bar on compact (and on a rotated phone), the navigation rail on
 * tablets at medium and expanded widths. Both read the same tab descriptors. The navigator places the rail beside the
 * scenes with `tabBarPosition: 'left'`, so this only chooses what to draw (Layout.md 7.3).
 */
export const AppTabBar = (props: BottomTabBarProps) => {
  const navChrome = useNavChrome();
  return navChrome === 'rail' ? <AppNavigationRail {...props} /> : <AppBottomTabBar {...props} />;
};
