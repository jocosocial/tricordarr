import {useNavigation} from '@react-navigation/native';
import React, {type PropsWithChildren, useCallback, useEffect} from 'react';
import {StyleSheet, View} from 'react-native';
import {Item} from 'react-navigation-header-buttons';

import {HEADER_TOUCH_INSET} from '#src/Components/Buttons/MaterialHeaderButton';
import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {AppDrawer} from '#src/Components/Drawers/AppDrawer';
import {useConfig} from '#src/Context/Contexts/ConfigContext';
import {DrawerContext} from '#src/Context/Contexts/DrawerContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {AppIcons} from '#src/Enums/Icons';
import {useNavChrome} from '#src/Hooks/Layout/useNavChrome';
import {navChromeHasModalDrawer} from '#src/Libraries/Layout/ShellLayout';

/**
 * Owns the modal drawer's open state, the persisted rail expanded preference, and the left header buttons (drawer
 * and back) the stacks use.
 */
export const DrawerProvider = ({children}: PropsWithChildren) => {
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const {appConfig, updateAppConfig} = useConfig();
  const railExpanded = appConfig.userPreferences.navRailExpanded;
  const navChrome = useNavChrome();
  const {styleDefaults} = useStyles();
  const navigation = useNavigation();

  // The modal drawer exists on the bottom bar chrome only. A width class flip to the rail (rotation, Split View) while
  // it is open closes it rather than leaving it stranded with no host. The rail's expanded state is a persisted preference, so a
  // flip leaves it alone.
  useEffect(() => {
    if (!navChromeHasModalDrawer(navChrome)) {
      setDrawerOpen(false);
    }
  }, [navChrome]);

  /** Persists whether the rail is docked open. */
  const setRailExpanded = useCallback(
    (expanded: boolean) => updateAppConfig({userPreferences: {navRailExpanded: expanded}}),
    [updateAppConfig],
  );

  /** Flips the persisted rail state. */
  const toggleRailExpanded = useCallback(
    () => updateAppConfig({userPreferences: {navRailExpanded: !railExpanded}}),
    [updateAppConfig, railExpanded],
  );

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
        railExpanded,
        setRailExpanded,
        toggleRailExpanded,
        getLeftMainHeaderButtons,
        getLeftBackHeaderButtons,
      }}>
      <AppDrawer>{children}</AppDrawer>
    </DrawerContext.Provider>
  );
};
