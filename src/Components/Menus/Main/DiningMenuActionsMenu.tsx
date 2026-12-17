import React from 'react';
import {Menu} from 'react-native-paper';

import {AppMenu} from '#src/Components/Menus/AppMenu';
import {MenuAnchor} from '#src/Components/Menus/MenuAnchor';
import {AppIcons} from '#src/Enums/Icons';
import {useMenu} from '#src/Hooks/Menu/useMenu';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';

interface DiningMenuActionsMenuProps {
  onSave: () => void;
  onShare: () => void;
  /** A save or share is under way, so both items wait. */
  busy: boolean;
}

/**
 * Actions menu of the dining menu screen: save the menu's file to a folder, open Cruise Settings, share the file, or
 * open Help.
 */
export const DiningMenuActionsMenu = ({onSave, onShare, busy}: DiningMenuActionsMenuProps) => {
  const {visible, openMenu, closeMenu} = useMenu();
  const openPath = useOpenPath();

  const anchor = <MenuAnchor title={'Actions'} iconName={AppIcons.menu} onPress={openMenu} />;

  return (
    <AppMenu visible={visible} onDismiss={closeMenu} anchor={anchor}>
      <Menu.Item
        title={'Save'}
        leadingIcon={AppIcons.save}
        disabled={busy}
        onPress={() => {
          closeMenu();
          onSave();
        }}
      />
      <Menu.Item
        title={'Cruise Settings'}
        leadingIcon={AppIcons.settings}
        onPress={() => openPath(AppPaths.cruiseSettings())}
      />
      <Menu.Item
        title={'Share'}
        leadingIcon={AppIcons.share}
        disabled={busy}
        onPress={() => {
          closeMenu();
          onShare();
        }}
      />
      <Menu.Item title={'Help'} leadingIcon={AppIcons.help} onPress={() => openPath(AppPaths.diningHelp())} />
    </AppMenu>
  );
};
