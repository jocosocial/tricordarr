import React from 'react';
import {StyleSheet} from 'react-native';
import {IconButton, Menu} from 'react-native-paper';

import {AppMenu} from '#src/Components/Menus/AppMenu';
import {AppIcons} from '#src/Enums/Icons';
import {useMenu} from '#src/Hooks/Menu/useMenu';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';

interface ScheduleNewMenuProps {
  /** Cruise day to pre-fill on the create screens. */
  cruiseDay: number;
}

/** Touch target of the + button, in points. */
const BUTTON_SIZE = 44;

const styles = StyleSheet.create({button: {width: BUTTON_SIZE, height: BUTTON_SIZE}});

/**
 * A + button with the choices the Day Planner's New button offers: a private event or an LFG on the given day.
 */
export const ScheduleNewMenu = ({cruiseDay}: ScheduleNewMenuProps) => {
  const {visible, openMenu, closeMenu} = useMenu();
  const openPath = useOpenPath();

  return (
    <AppMenu
      visible={visible}
      onDismiss={closeMenu}
      anchor={
        <IconButton
          icon={AppIcons.new}
          size={24}
          style={styles.button}
          onPress={openMenu}
          accessibilityLabel={'New'}
          testID={'scheduleYourDayNew-button'}
        />
      }>
      <Menu.Item
        title={'Private Event'}
        leadingIcon={AppIcons.eventCreate}
        onPress={() => openPath(AppPaths.personalEventCreate({cruiseDay}))}
        testID={'scheduleYourDayPrivate-menuitem'}
      />
      <Menu.Item
        title={'LFG'}
        leadingIcon={AppIcons.lfgCreate}
        onPress={() => openPath(AppPaths.lfgCreate({cruiseDay}))}
        testID={'scheduleYourDayLfg-menuitem'}
      />
    </AppMenu>
  );
};
