import React from 'react';
import {Menu} from 'react-native-paper';

import {AppMenu} from '#src/Components/Menus/AppMenu';
import {MenuAnchor} from '#src/Components/Menus/MenuAnchor';
import {AppIcons} from '#src/Enums/Icons';
import {useMenu} from '#src/Hooks/Menu/useMenu';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';

/**
 * Actions menu of the dining venue list and venue screens: Cruise Settings, where the ship is chosen, and Help.
 */
export const DiningScreenActionsMenu = () => {
  const {visible, openMenu, closeMenu} = useMenu();
  const openPath = useOpenPath();

  const anchor = <MenuAnchor title={'Actions'} iconName={AppIcons.menu} onPress={openMenu} />;

  return (
    <AppMenu visible={visible} onDismiss={closeMenu} anchor={anchor}>
      <Menu.Item
        title={'Cruise Settings'}
        leadingIcon={AppIcons.settings}
        onPress={() => openPath(AppPaths.cruiseSettings())}
      />
      <Menu.Item title={'Help'} leadingIcon={AppIcons.help} onPress={() => openPath(AppPaths.diningHelp())} />
    </AppMenu>
  );
};
