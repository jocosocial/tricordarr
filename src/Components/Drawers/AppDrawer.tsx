import {useBackHandler} from '@react-native-community/hooks';
import {useNavigation} from '@react-navigation/native';
import * as React from 'react';
import {type PropsWithChildren, useCallback, useEffect, useMemo} from 'react';
import {StyleSheet} from 'react-native';
import {Drawer} from 'react-native-drawer-layout';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {DrawerSectionList} from '#src/Components/Drawers/DrawerSectionList';
import {useDrawer} from '#src/Context/Contexts/DrawerContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useNavChrome} from '#src/Hooks/Layout/useNavChrome';

/**
 * The modal drawer around the app, used on the bottom bar chrome only. With a navigation rail the same contents live
 * in the rail's overlay instead, so it stays closed (`open` is gated on the chrome) and its swipe stays disabled.
 */
export const AppDrawer = ({children}: PropsWithChildren) => {
  const {drawerOpen, setDrawerOpen} = useDrawer();
  const navChrome = useNavChrome();
  const {commonStyles} = useStyles();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const open = drawerOpen && navChrome === 'bottomBar';

  const styles = useMemo(
    () =>
      StyleSheet.create({
        drawer: {
          ...commonStyles.background,
          paddingTop: insets.top,
          paddingBottom: insets.bottom,
        },
      }),
    [commonStyles.background, insets.bottom, insets.top],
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

  const renderDrawerContent = useCallback(() => <DrawerSectionList />, []);

  return (
    <Drawer
      drawerStyle={styles.drawer}
      open={open}
      onOpen={onDrawerOpen}
      onClose={onDrawerClose}
      // Edge-swipe is off on every chrome: the hamburger opens the drawer on compact, and a rail never has a modal one.
      swipeEnabled={false}
      renderDrawerContent={renderDrawerContent}>
      {children}
    </Drawer>
  );
};
