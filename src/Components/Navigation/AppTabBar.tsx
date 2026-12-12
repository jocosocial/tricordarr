import type {BottomTabBarProps} from '@react-navigation/bottom-tabs';
import React, {useEffect} from 'react';

import {AppBottomTabBar} from '#src/Components/Navigation/AppBottomTabBar';
import {AppNavigationRail} from '#src/Components/Navigation/AppNavigationRail';
import {useLayout} from '#src/Context/Contexts/LayoutContext';
import {useTabBarProps} from '#src/Context/Contexts/TabBarPropsContext';
import {useNavChrome} from '#src/Hooks/Layout/useNavChrome';
import {useLeaveMoreTabOnBottomBar} from '#src/Hooks/UI/useLeaveMoreTabOnBottomBar';
import {navChromeHasBottomBar} from '#src/Libraries/Layout/ShellLayout';

/**
 * The tab navigator's custom tab bar: the bottom bar on compact (and on a rotated phone), the navigation rail on a
 * tablet when TABLET_NAV_CHROME is 'rail', and nothing at all when it is 'drawer'. The navigator places the rail
 * beside the scenes with `tabBarPosition: 'left'`, so this only chooses what to draw (Layout.md 7.3). The rail reads the tabs
 * from the props published below, like the drawer's Main section, not from its own props.
 *
 * Without a bottom bar there is no footer, so `footerHeight` is 0 for CallOverlay, the Lightbox snackbar and anything
 * else reading it (RootStackNavigator restores a stale height only on the bottom bar chrome). The tabs then live in
 * the drawer's Main section, which reads them from the props published here. If the chrome flips to the bottom bar while
 * the hidden More tab is focused, it moves the user out of that tab (useLeaveMoreTabOnBottomBar).
 */
export const AppTabBar = (props: BottomTabBarProps) => {
  const navChrome = useNavChrome();
  const {footerHeight} = useLayout();
  const {setTabBarProps} = useTabBarProps();
  const hasBottomBar = navChromeHasBottomBar(navChrome);
  const {navigation, state, descriptors} = props;

  useLeaveMoreTabOnBottomBar({navigation, state});

  useEffect(() => {
    if (!hasBottomBar) {
      footerHeight.set(0);
    }
  }, [footerHeight, hasBottomBar]);

  useEffect(() => {
    if (!hasBottomBar) {
      setTabBarProps({navigation, state, descriptors});
    }
  }, [hasBottomBar, navigation, state, descriptors, setTabBarProps]);

  // Withdraw the props when the bar goes away (a chrome flip back to the bottom bar, or the navigator unmounting).
  useEffect(() => () => setTabBarProps(undefined), [setTabBarProps]);

  switch (navChrome) {
    case 'bottomBar':
      return <AppBottomTabBar {...props} />;
    case 'rail':
      return <AppNavigationRail />;
    case 'drawer':
      return null;
  }
};
