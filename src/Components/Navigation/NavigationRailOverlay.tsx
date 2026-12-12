import {useBackHandler} from '@react-native-community/hooks';
import type {BottomTabBarProps} from '@react-navigation/bottom-tabs';
import React, {useCallback, useEffect, useMemo} from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {Badge, Divider, Drawer as PaperDrawer} from 'react-native-paper';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {DrawerSectionList} from '#src/Components/Drawers/DrawerSectionList';
import {NavigationRailHamburger} from '#src/Components/Navigation/NavigationRailHamburger';
import type {TabBarItem} from '#src/Components/Navigation/TabBarItems';
import {useDrawer} from '#src/Context/Contexts/DrawerContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {useRailTabPress} from '#src/Hooks/UI/useRailTabPress';
import {RAIL_EXPANDED_WIDTH} from '#src/Libraries/Layout/NavRail';
import {navigationRef} from '#src/Libraries/NavigationRef';

interface NavigationRailOverlayProps extends BottomTabBarProps {
  items: TabBarItem[];
  /** The drawer row for the destination the More tab is showing, if any. */
  activeDrawerKey?: string;
}

/** The unread count on a pinned tab row. */
const renderBadge = (badge: number | string | undefined) => <Badge>{badge}</Badge>;

/**
 * The 260pt rail the hamburger opens: the five tabs pinned with labels and badges, a divider, then the full drawer
 * contents scrolling below. It overlays the content with a scrim and never pushes it. Closes on a scrim tap, on
 * selecting an item (each press handler collapses it), on Android Back, and on any navigation state change (a
 * notification tap, say). Absolutely positioned inside the tab navigator's row, so it covers the 80pt rail.
 */
export const NavigationRailOverlay = ({items, activeDrawerKey, navigation, state}: NavigationRailOverlayProps) => {
  const {theme} = useAppTheme();
  const insets = useSafeAreaInsets();
  const {railExpanded, setRailExpanded} = useDrawer();
  const onTabPress = useRailTabPress({navigation, state});

  const close = useCallback(() => setRailExpanded(false), [setRailExpanded]);

  // Re-registers when the rail opens, so it runs ahead of the root back handler that would otherwise swallow Back.
  const handleBackPress = useCallback(() => {
    if (railExpanded) {
      setRailExpanded(false);
      return true;
    }
    return false;
  }, [railExpanded, setRailExpanded]);
  useBackHandler(handleBackPress);

  useEffect(() => navigationRef.addListener('state', close), [close]);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        scrim: {
          position: 'absolute',
          top: 0,
          bottom: 0,
          left: 0,
          right: 0,
          zIndex: 10,
          backgroundColor: theme.colors.backdrop,
        },
        panel: {
          position: 'absolute',
          top: 0,
          bottom: 0,
          left: 0,
          width: RAIL_EXPANDED_WIDTH,
          zIndex: 11,
          elevation: 11,
          paddingTop: insets.top,
          paddingBottom: insets.bottom,
          backgroundColor: theme.colors.elevation.level2,
        },
        hamburger: {
          paddingHorizontal: 16,
          paddingVertical: 12,
        },
        pinned: {
          paddingHorizontal: 12,
        },
        divider: {
          marginVertical: 8,
        },
        list: {
          flex: 1,
        },
      }),
    [insets.bottom, insets.top, theme.colors.backdrop, theme.colors.elevation.level2],
  );

  return (
    <>
      <Pressable
        style={styles.scrim}
        onPress={close}
        testID={'navigationRailScrim-button'}
        accessibilityRole={'button'}
        accessibilityLabel={'Close navigation menu'}
      />
      <View style={styles.panel}>
        <View style={styles.hamburger}>
          <NavigationRailHamburger onPress={close} expanded={true} />
        </View>
        <View style={styles.pinned}>
          {items.map(item => (
            <PaperDrawer.Item
              key={item.route.key}
              label={item.label}
              icon={({color}) => item.renderIcon(item.focused, color)}
              active={item.focused}
              onPress={() => {
                close();
                onTabPress(item);
              }}
              right={item.badge ? () => renderBadge(item.badge) : undefined}
            />
          ))}
        </View>
        <Divider style={styles.divider} />
        <View style={styles.list}>
          <DrawerSectionList activeKey={activeDrawerKey} />
        </View>
      </View>
    </>
  );
};
