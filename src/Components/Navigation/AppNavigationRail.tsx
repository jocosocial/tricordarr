import type {BottomTabBarProps} from '@react-navigation/bottom-tabs';
import React, {useCallback, useMemo} from 'react';
import {StyleSheet, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {NavigationRailHamburger} from '#src/Components/Navigation/NavigationRailHamburger';
import {NavigationRailItem} from '#src/Components/Navigation/NavigationRailItem';
import {NavigationRailOverlay} from '#src/Components/Navigation/NavigationRailOverlay';
import {getTabBarItems, type TabBarItem} from '#src/Components/Navigation/TabBarItems';
import {useDrawer} from '#src/Context/Contexts/DrawerContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {useRailTabPress} from '#src/Hooks/UI/useRailTabPress';
import {RAIL_WIDTH} from '#src/Libraries/Layout/NavRail';

/**
 * The tablet navigation rail (Layout.md section 7): an 80pt column of the hamburger and the five tabs, each with its
 * unread badge, rendered by the tab navigator's custom tab bar in the slot `tabBarPosition: 'left'` gives it. It is
 * a layout sibling of the scenes, so they are inset by its width and never lie under it. Always the starting state;
 * the hamburger opens NavigationRailOverlay over everything, which never reflows the content.
 *
 * Pinned to the window edge from the top inset to the bottom inset. It is a fixed column of five tabs and does not
 * scroll or bounce: dragging it must do nothing. Whatever overflows is clipped, not scrolled.
 *
 * The tab navigator's AppTabBar zeroes `footerHeight` (no bottom bar) and publishes the tab props.
 */
export const AppNavigationRail = (props: BottomTabBarProps) => {
  const {theme} = useAppTheme();
  const insets = useSafeAreaInsets();
  const {railExpanded, setRailExpanded} = useDrawer();
  const items = useMemo(() => getTabBarItems(props), [props]);
  const onTabPress = useRailTabPress(props);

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
        items: {
          flex: 1,
          paddingBottom: 8,
          overflow: 'hidden',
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
        <View style={styles.items}>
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
        </View>
      </View>
      {railExpanded && <NavigationRailOverlay />}
    </>
  );
};
