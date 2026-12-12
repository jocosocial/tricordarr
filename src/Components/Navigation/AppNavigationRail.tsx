import type {BottomTabBarProps} from '@react-navigation/bottom-tabs';
import React, {useCallback, useEffect, useMemo} from 'react';
import {ScrollView, StyleSheet, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {NavigationRailHamburger} from '#src/Components/Navigation/NavigationRailHamburger';
import {NavigationRailItem} from '#src/Components/Navigation/NavigationRailItem';
import {NavigationRailOverlay} from '#src/Components/Navigation/NavigationRailOverlay';
import {getTabBarItems, type TabBarItem} from '#src/Components/Navigation/TabBarItems';
import {useDrawer} from '#src/Context/Contexts/DrawerContext';
import {useLayout} from '#src/Context/Contexts/LayoutContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {useRailTabPress} from '#src/Hooks/UI/useRailTabPress';
import {getDrawerItemKeyForRoute} from '#src/Libraries/Drawer/DrawerSections';
import {RAIL_WIDTH} from '#src/Libraries/Layout/NavRail';
import {getMoreRootRouteName} from '#src/Libraries/MoreTab';
import {BottomTabComponents} from '#src/Navigation/Tabs/Bottom/BottomTabComponents';

/**
 * The tablet navigation rail (Layout.md section 7): an 80pt column of the hamburger and the five tabs, each with its
 * unread badge, rendered by the tab navigator's custom tab bar in the slot `tabBarPosition: 'left'` gives it. It is
 * a layout sibling of the scenes, so they are inset by its width and never lie under it. Always the starting state;
 * the hamburger opens NavigationRailOverlay over everything, which never reflows the content.
 *
 * Pinned to the window edge from the top inset to the bottom inset. A ScrollView holds the tabs so a long list
 * (or a large text size) scrolls instead of clipping.
 */
export const AppNavigationRail = (props: BottomTabBarProps) => {
  const {theme} = useAppTheme();
  const insets = useSafeAreaInsets();
  const {footerHeight} = useLayout();
  const {railExpanded, setRailExpanded} = useDrawer();
  const items = useMemo(() => getTabBarItems(props), [props]);
  const onTabPress = useRailTabPress(props);

  // The More tab, when focused, shows a drawer destination; the rail highlights that row's drawer item (in the overlay)
  // and no tab. Tabs are highlighted by their own `focused`.
  const moreRoute = props.state.routes.find(route => route.name === BottomTabComponents.moreTab);
  const moreFocused = props.state.routes[props.state.index]?.key === moreRoute?.key;
  const activeDrawerKey = moreFocused ? getDrawerItemKeyForRoute(getMoreRootRouteName(moreRoute)) : undefined;

  // No bottom bar means no footer: CallOverlay, the Lightbox snackbar and anything else reading footerHeight sit on the
  // window edge. RootStackNavigator restores a stale height only if it saved one, which it skips while the rail shows.
  useEffect(() => {
    footerHeight.set(0);
  }, [footerHeight]);

  const toggleExpanded = useCallback(() => setRailExpanded(prev => !prev), [setRailExpanded]);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        rail: {
          width: RAIL_WIDTH,
          paddingTop: insets.top,
          paddingBottom: insets.bottom,
          backgroundColor: theme.colors.elevation.level2,
          borderRightWidth: StyleSheet.hairlineWidth,
          borderRightColor: theme.colors.outlineVariant,
        },
        hamburger: {
          alignItems: 'center',
          paddingVertical: 12,
        },
        scroll: {
          flex: 1,
        },
        items: {
          paddingBottom: 8,
        },
      }),
    [insets.bottom, insets.top, theme.colors.elevation.level2, theme.colors.outlineVariant],
  );

  return (
    <>
      <View style={styles.rail}>
        <View style={styles.hamburger}>
          <NavigationRailHamburger onPress={toggleExpanded} expanded={railExpanded} />
        </View>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.items}
          scrollsToTop={false}
          showsVerticalScrollIndicator={false}>
          {items.map((item: TabBarItem) => (
            <NavigationRailItem
              key={item.route.key}
              label={item.label}
              active={item.focused}
              badge={item.badge}
              renderIcon={item.renderIcon}
              onPress={() => onTabPress(item)}
              testID={`navigationRail${item.label.replace(/\W/g, '')}-button`}
            />
          ))}
        </ScrollView>
      </View>
      {railExpanded && <NavigationRailOverlay {...props} items={items} activeDrawerKey={activeDrawerKey} />}
    </>
  );
};
