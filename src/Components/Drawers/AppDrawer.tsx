import {useBackHandler} from '@react-native-community/hooks';
import {useNavigation} from '@react-navigation/native';
import * as React from 'react';
import {type PropsWithChildren, useCallback, useEffect, useMemo} from 'react';
import {StyleSheet} from 'react-native';
import {Drawer} from 'react-native-drawer-layout';

import {DrawerSectionList} from '#src/Components/Drawers/DrawerSectionList';
import {useDrawer} from '#src/Context/Contexts/DrawerContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {CappedTextScope} from '#src/Context/Providers/CappedTextScope';
import {useNavChrome} from '#src/Hooks/Layout/useNavChrome';
import {navChromeHasModalDrawer} from '#src/Libraries/Layout/ShellLayout';

/**
 * The modal drawer around the app, on the bottom bar chrome (phones and compact widths), opened by the header
 * hamburger only: edge swiping is off. With the docked navigation rail the same contents live in the rail instead, so
 * the drawer stays closed (`open` is gated on the chrome).
 */
export const AppDrawer = ({children}: PropsWithChildren) => {
  const {drawerOpen, setDrawerOpen} = useDrawer();
  const navChrome = useNavChrome();
  const {commonStyles} = useStyles();
  const navigation = useNavigation();
  const open = drawerOpen && navChromeHasModalDrawer(navChrome);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        drawer: {
          ...commonStyles.background,
        },
      }),
    [commonStyles.background],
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

  const renderDrawerContent = useCallback(
    () => (
      <CappedTextScope>
        <DrawerSectionList padTop={true} />
      </CappedTextScope>
    ),
    [],
  );

  return (
    <Drawer
      drawerStyle={styles.drawer}
      drawerType={'front'}
      open={open}
      onOpen={onDrawerOpen}
      onClose={onDrawerClose}
      swipeEnabled={false}
      renderDrawerContent={renderDrawerContent}>
      {children}
    </Drawer>
  );
};
