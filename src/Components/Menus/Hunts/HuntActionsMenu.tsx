import React from 'react';
import {Menu} from 'react-native-paper';

import {AppMenu} from '#src/Components/Menus/AppMenu';
import {ShareMenuItem} from '#src/Components/Menus/Items/ShareMenuItem';
import {MenuAnchor} from '#src/Components/Menus/MenuAnchor';
import {AppIcons} from '#src/Enums/Icons';
import {useMenu} from '#src/Hooks/Menu/useMenu';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {ShareContentType} from '#src/Libraries/Sharing';

interface HuntActionsMenuProps {
  contentType: ShareContentType.hunt | ShareContentType.puzzle;
  contentID: string;
}

/**
 * Three-dots menu for hunt and puzzle screens: share this item, then help.
 */
export const HuntActionsMenu = ({contentType, contentID}: HuntActionsMenuProps) => {
  const {visible, openMenu, closeMenu} = useMenu();
  const openPath = useOpenPath();

  return (
    <AppMenu visible={visible} onDismiss={closeMenu} anchor={<MenuAnchor title={'Actions'} onPress={openMenu} />}>
      <ShareMenuItem contentType={contentType} contentID={contentID} closeMenu={closeMenu} />
      <Menu.Item
        title={'Help'}
        leadingIcon={AppIcons.help}
        onPress={() => {
          closeMenu();
          openPath(AppPaths.huntHelp());
        }}
      />
    </AppMenu>
  );
};
