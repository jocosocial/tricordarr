import {useBackHandler} from '@react-native-community/hooks';
import {useNavigation} from '@react-navigation/native';
import * as React from 'react';
import {type PropsWithChildren, useCallback, useEffect, useMemo} from 'react';
import {StyleSheet} from 'react-native';
import {Drawer} from 'react-native-drawer-layout';

import {DrawerSectionList} from '#src/Components/Drawers/DrawerSectionList';
import {useDrawer} from '#src/Context/Contexts/DrawerContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useNavChrome} from '#src/Hooks/Layout/useNavChrome';
import {useAtStackRoot} from '#src/Hooks/UI/useAtStackRoot';
import {isDrawerSwipeEnabled, isModalDrawerOpen} from '#src/Libraries/Drawer/DrawerSwipe';
import {TABLET_DRAWER_WIDTH} from '#src/Libraries/Layout/NavRail';

/**
 * The modal drawer around the app, used on the bottom bar and drawer chromes. With a navigation rail the same contents
 * live in the rail's overlay instead, so it stays closed (`open` is gated on the chrome) and its swipe stays disabled.
 *
 * On the drawer chrome (tablet) it is the only way to the five tabs: a front drawer 260pt wide over a scrim, opened by
 * the header hamburger or by dragging in from the left edge (as slowly as you like), closed by dragging it anywhere. It
 * is one scrolling list (DrawerSectionList). The edge swipe stands down on a screen deeper in a stack, where the stack's
 * own back gesture owns the edge. Compact keeps the default drawer width and the hamburger-only opening.
 */
export const AppDrawer = ({children}: PropsWithChildren) => {
  const {drawerOpen, setDrawerOpen} = useDrawer();
  const navChrome = useNavChrome();
  const {commonStyles} = useStyles();
  const navigation = useNavigation();
  const atStackRoot = useAtStackRoot();
  const open = isModalDrawerOpen({drawerOpen, navChrome});
  const swipeEnabled = isDrawerSwipeEnabled({navChrome, atStackRoot});

  const styles = useMemo(
    () =>
      StyleSheet.create({
        drawer: {
          ...commonStyles.background,
          ...(navChrome === 'drawer' ? {width: TABLET_DRAWER_WIDTH} : undefined),
        },
      }),
    [commonStyles.background, navChrome],
  );

  /**
   * Close drawer when navigation events occur. Previously this was a function
   * that took a URL and closed the drawer. But that didn't account for tapping
   * a notification quick action (such as notification settings) which would
   * trigger a navigation event but would not close the drawer.
   */
  useEffect(() => {
    if (!open) {
      return;
    }
    const unsubscribe = navigation.addListener('state', () => {
      setDrawerOpen(false);
    });
    return unsubscribe;
  }, [navigation, open, setDrawerOpen]);

  /**
   * Stable open/close handlers. react-native-drawer-layout restarts its
   * spring whenever these identities change.
   */
  const onDrawerOpen = useCallback(() => {
    setDrawerOpen(true);
  }, [setDrawerOpen]);

  const onDrawerClose = useCallback(() => {
    setDrawerOpen(false);
  }, [setDrawerOpen]);

  /**
   * Close the drawer on Android Back before navigation or the root exit guard.
   */
  const handleDrawerBackPress = useCallback(() => {
    if (open) {
      setDrawerOpen(false);
      return true;
    }
    return false;
  }, [open, setDrawerOpen]);

  useBackHandler(handleDrawerBackPress);

  const renderDrawerContent = useCallback(() => <DrawerSectionList padTop={true} />, []);

  return (
    <Drawer
      drawerStyle={styles.drawer}
      drawerType={'front'}
      open={open}
      onOpen={onDrawerOpen}
      onClose={onDrawerClose}
      swipeEnabled={swipeEnabled}
      renderDrawerContent={renderDrawerContent}>
      {children}
    </Drawer>
  );
};
