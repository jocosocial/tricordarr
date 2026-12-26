import {useBackHandler} from '@react-native-community/hooks';
import {useNavigation} from '@react-navigation/native';
import React, {type PropsWithChildren, useCallback, useEffect} from 'react';
import {StyleSheet, View} from 'react-native';
import {Item} from 'react-navigation-header-buttons';

import {HEADER_TOUCH_INSET} from '#src/Components/Buttons/MaterialHeaderButton';
import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {AppDrawer} from '#src/Components/Drawers/AppDrawer';
import {DrawerContext} from '#src/Context/Contexts/DrawerContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {AppIcons} from '#src/Enums/Icons';
import {useNavChrome} from '#src/Hooks/Layout/useNavChrome';
import {navChromeHasModalDrawer} from '#src/Libraries/Layout/ShellLayout';

/**
 * Owns the drawer's open state, on every navigation chrome, and the left header buttons (drawer and back) the stacks
 * use.
 */
export const DrawerProvider = ({children}: PropsWithChildren) => {
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const navChrome = useNavChrome();
  const {styleDefaults} = useStyles();
  const navigation = useNavigation();

  // A change of chrome (rotation, Split View) swaps the modal drawer for the rail or back. Neither opens on its own.
  useEffect(() => {
    setDrawerOpen(false);
  }, [navChrome]);

  /**
   * Close drawer when navigation events occur. Previously this was a function
   * that took a URL and closed the drawer. But that didn't account for tapping
   * a notification quick action (such as notification settings) which would
   * trigger a navigation event but would not close the drawer.
   */
  useEffect(() => {
    if (!drawerOpen) {
      return;
    }
    const unsubscribe = navigation.addListener('state', () => {
      setDrawerOpen(false);
    });
    return unsubscribe;
  }, [navigation, drawerOpen]);

  /**
   * Close the drawer on Android Back before navigation or the root exit guard.
   */
  const handleDrawerBackPress = useCallback(() => {
    if (drawerOpen) {
      setDrawerOpen(false);
      return true;
    }
    return false;
  }, [drawerOpen]);

  useBackHandler(handleDrawerBackPress);

  /**
   * In the switch from NativeStack to Stack, the header buttons were rendering
   * at the edges of the screen. The button's own touch target now insets the icon from the edge; this container only
   * sets the gap between the drawer (or back) button and the title. Generally used at the root of the stacks.
   */
  const styles = StyleSheet.create({
    container: {
      // The header button's touch target extends past the right of its icon, which would push the title right. The gap
      // to the title shrinks by the same amount so the title keeps its distance from the icon.
      marginRight: styleDefaults.marginSize * 1.5 - HEADER_TOUCH_INSET,
    },
  });

  /**
   * Reminder to future self: this is what provides the hamburger menu at the root of the stacks. It opens the modal
   * drawer on the bottom bar chrome. On the rail chrome the hamburger lives at the top of the rail instead, so the
   * header gets nothing.
   */
  const getLeftMainHeaderButtons = useCallback(() => {
    if (!navChromeHasModalDrawer(navChrome)) {
      return null;
    }
    return (
      <View style={styles.container}>
        <MaterialHeaderButtons left>
          <Item
            title={'Drawer'}
            iconName={AppIcons.drawer}
            testID={'drawerToggle-button'}
            onPress={() => setDrawerOpen(prevOpen => !prevOpen)}
          />
        </MaterialHeaderButtons>
      </View>
    );
  }, [navChrome, setDrawerOpen, styles]);

  /**
   * Dedupe with HeaderBackButton.tsx.
   */
  const getLeftBackHeaderButtons = useCallback(() => {
    return (
      <View style={styles.container}>
        <MaterialHeaderButtons left>
          <Item title={'Back'} iconName={AppIcons.back} onPress={() => navigation.goBack()} />
        </MaterialHeaderButtons>
      </View>
    );
  }, [styles, navigation]);

  return (
    <DrawerContext.Provider
      value={{
        drawerOpen,
        setDrawerOpen,
        getLeftMainHeaderButtons,
        getLeftBackHeaderButtons,
      }}>
      <AppDrawer>{children}</AppDrawer>
    </DrawerContext.Provider>
  );
};
