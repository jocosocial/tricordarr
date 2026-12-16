import type {BottomTabBarProps} from '@react-navigation/bottom-tabs';
import React, {useEffect} from 'react';

import {AppBottomTabBar} from '#src/Components/Navigation/AppBottomTabBar';
import {AppNavigationRail} from '#src/Components/Navigation/AppNavigationRail';
import {useLayout} from '#src/Context/Contexts/LayoutContext';
import {useTabBarProps} from '#src/Context/Contexts/TabBarPropsContext';
import {CappedTextScope} from '#src/Context/Providers/CappedTextScope';
import {useNavChrome} from '#src/Hooks/Layout/useNavChrome';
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

  // Without a bottom bar there is no footer, so footerHeight is 0 for CallOverlay, the Lightbox snackbar and anything
  // else reading it (RootStackNavigator restores a stale height only on the bottom bar chrome).
  useEffect(() => {
    if (!hasBottomBar) {
      footerHeight.set(0);
    }
  }, [footerHeight, hasBottomBar]);

  // The rail and the drawer read the tabs from these published props, not from the rail's own props: the Main section,
  // the active destination row, and the destination press handler (useOpenDestination), on every chrome.
  useEffect(() => {
    setTabBarProps({navigation, state, descriptors});
  }, [navigation, state, descriptors, setTabBarProps]);

  // Withdraw the props when the navigator unmounts.
  useEffect(() => () => setTabBarProps(undefined), [setTabBarProps]);

  switch (navChrome) {
    case 'bottomBar':
      return (
        <CappedTextScope>
          <AppBottomTabBar {...props} />
        </CappedTextScope>
      );
    case 'rail':
      return (
        <CappedTextScope>
          <AppNavigationRail />
        </CappedTextScope>
      );
  }
};
