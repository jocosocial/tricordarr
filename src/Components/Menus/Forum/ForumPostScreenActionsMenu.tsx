import React from 'react';
import {Menu} from 'react-native-paper';
import {Item} from 'react-navigation-header-buttons';

import {AppMenu} from '#src/Components/Menus/AppMenu';
import {AppIcons} from '#src/Enums/Icons';
import {useMenu} from '#src/Hooks/Menu/useMenu';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';

interface ForumPostScreenActionsMenuProps {
  /** The path of the help screen (`AppPaths`) the Help item opens. */
  helpPath: string;
}

/**
 * Header actions menu for screens that list forum posts, giving access to Forum Settings and Help.
 */
export const ForumPostScreenActionsMenu = ({helpPath}: ForumPostScreenActionsMenuProps) => {
  const {visible, openMenu, closeMenu} = useMenu();
  const openPath = useOpenPath();

  return (
    <AppMenu
      visible={visible}
      onDismiss={closeMenu}
      anchor={<Item title={'Actions'} iconName={AppIcons.menu} onPress={openMenu} />}>
      <Menu.Item
        title={'Settings'}
        leadingIcon={AppIcons.settings}
        onPress={() => {
          closeMenu();
          openPath(AppPaths.forumSettings());
        }}
      />
      <Menu.Item
        title={'Help'}
        leadingIcon={AppIcons.help}
        onPress={() => {
          closeMenu();
          openPath(helpPath);
        }}
      />
    </AppMenu>
  );
};
