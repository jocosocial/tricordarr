import {useBackHandler} from '@react-native-community/hooks';
import React, {useCallback, useEffect, useMemo} from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {DrawerSectionList} from '#src/Components/Drawers/DrawerSectionList';
import {NavigationRailHamburger} from '#src/Components/Navigation/NavigationRailHamburger';
import {useDrawer} from '#src/Context/Contexts/DrawerContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {RAIL_EXPANDED_WIDTH} from '#src/Libraries/Layout/NavRail';
import {navigationRef} from '#src/Libraries/NavigationRef';

/**
 * The 260pt rail the hamburger opens: the drawer contents (Main with the five tabs, then everything else) in one
 * scrolling list under a pinned close button. It overlays the content with a scrim and never pushes it. Closes on a
 * scrim tap, on selecting an item (the press handler collapses it), on Android Back, and on any navigation state
 * change (a notification tap, say). Absolutely positioned inside the tab navigator's row, so it covers the 80pt rail.
 */
export const NavigationRailOverlay = () => {
  const {theme} = useAppTheme();
  const insets = useSafeAreaInsets();
  const {railExpanded, setRailExpanded} = useDrawer();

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
          backgroundColor: theme.colors.elevation.level2,
        },
        hamburger: {
          paddingHorizontal: 16,
          paddingVertical: 12,
        },
        list: {
          flex: 1,
        },
      }),
    [insets.top, theme.colors.backdrop, theme.colors.elevation.level2],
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
        <View style={styles.list}>
          <DrawerSectionList />
        </View>
      </View>
    </>
  );
};
