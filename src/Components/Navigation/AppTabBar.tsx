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
 * The tab navigator's custom tab bar. It draws the navigation chrome the window calls for (`useNavChrome`, Layout.md
 * 7.1) and keeps the shell state that depends on it in step. The navigator lays the rail out beside the scenes
 * (`tabBarPosition: 'left'`), so this only chooses what to draw.
 */
export const AppTabBar = (props: BottomTabBarProps) => {
  const navChrome = useNavChrome();
  const {footerHeight} = useLayout();
  const {setTabBarProps} = useTabBarProps();
  const hasBottomBar = navChromeHasBottomBar(navChrome);
  const {navigation, state, descriptors} = props;

  // The hidden More tab has no button on the bottom bar, so a flip to it while that tab is focused moves the user out.
  useLeaveMoreTabOnBottomBar({navigation, state});

  // Without a bottom bar there is no footer, so footerHeight is 0 for CallOverlay, the Lightbox snackbar and anything
  // else reading it (RootStackNavigator restores a stale height only on the bottom bar chrome).
  useEffect(() => {
    if (!hasBottomBar) {
      footerHeight.set(0);
    }
  }, [footerHeight, hasBottomBar]);

  // The rail and its drawer data read the tabs from these published props, not from the rail's own props. Published
  // only on the rail. A chrome flip to the bottom bar withdraws them, or the phone drawer would keep drawing the last
  // More root as active from the rail's final state.
  useEffect(() => {
    setTabBarProps(hasBottomBar ? undefined : {navigation, state, descriptors});
  }, [hasBottomBar, navigation, state, descriptors, setTabBarProps]);

  // Withdraw the props when the navigator unmounts.
  useEffect(() => () => setTabBarProps(undefined), [setTabBarProps]);

  switch (navChrome) {
    case 'bottomBar':
      return <AppBottomTabBar {...props} />;
    case 'rail':
      return <AppNavigationRail />;
  }
};
