import {useNavigation} from '@react-navigation/native';
import React, {type PropsWithChildren, useCallback} from 'react';
import {StyleSheet, View} from 'react-native';
import {Item} from 'react-navigation-header-buttons';

import {HEADER_ICON_SIZE} from '#src/Components/Buttons/MaterialHeaderButton';
import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {AppDrawer} from '#src/Components/Drawers/AppDrawer';
import {DrawerContext} from '#src/Context/Contexts/DrawerContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {AppIcons} from '#src/Enums/Icons';
import {AppConstants} from '#src/Libraries/AppConstants';

export const DrawerProvider = ({children}: PropsWithChildren) => {
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const {styleDefaults} = useStyles();
  const navigation = useNavigation();

  /**
   * In the switch from NativeStack to Stack, the header buttons were rendering
   * at the edges of the screen. This adds appropriate padding when the DrawerProvider
   * is providing buttons. Which is generally at the root of the stacks.
   */
  const styles = StyleSheet.create({
    container: {
      paddingLeft: 12,
      // The header buttons are padded out to the minimum touch target, which widens the group and would push the
      // title right. The gap to the title shrinks by the same amount so the title stays where it was.
      marginRight: styleDefaults.marginSize * 1.5 - (AppConstants.minTouchTarget - HEADER_ICON_SIZE),
    },
  });

  /**
   * Reminder to future self: this is what provides the hamburger menu at the root of the stacks.
   */
  const getLeftMainHeaderButtons = useCallback(() => {
    return (
      <View style={styles.container}>
        <MaterialHeaderButtons left>
          <Item title={'Drawer'} iconName={AppIcons.drawer} onPress={() => setDrawerOpen(prevOpen => !prevOpen)} />
        </MaterialHeaderButtons>
      </View>
    );
  }, [setDrawerOpen, styles]);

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
    <DrawerContext.Provider value={{drawerOpen, setDrawerOpen, getLeftMainHeaderButtons, getLeftBackHeaderButtons}}>
      <AppDrawer>{children}</AppDrawer>
    </DrawerContext.Provider>
  );
};
