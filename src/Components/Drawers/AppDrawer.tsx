import * as React from 'react';
import {type PropsWithChildren, useCallback, useMemo} from 'react';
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
 * hamburger only: edge swiping is off. On a tablet the navigation rail widens over
 * the content instead, so this one stays closed (`open` is gated on the chrome).
 */
export const AppDrawer = ({children}: PropsWithChildren) => {
  const {drawerOpen, setDrawerOpen} = useDrawer();
  const navChrome = useNavChrome();
  const {commonStyles} = useStyles();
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
   * Stable open/close handlers. react-native-drawer-layout restarts its
   * spring whenever these identities change.
   */
  const onDrawerOpen = useCallback(() => {
    setDrawerOpen(true);
  }, [setDrawerOpen]);

  const onDrawerClose = useCallback(() => {
    setDrawerOpen(false);
  }, [setDrawerOpen]);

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
