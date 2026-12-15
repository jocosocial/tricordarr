import * as React from 'react';
import {Menu} from 'react-native-paper';
import {Item} from 'react-navigation-header-buttons';

import {AppMenu} from '#src/Components/Menus/AppMenu';
import {ShareMenuItem} from '#src/Components/Menus/Items/ShareMenuItem';
import {UserVCardDownloadMenuItem} from '#src/Components/Menus/User/UserVCardDownloadMenuItem';
import {AppIcons} from '#src/Enums/Icons';
import {useMenu} from '#src/Hooks/Menu/useMenu';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {ShareContentType} from '#src/Libraries/Sharing';
import type {UserHeader} from '#src/Structs/ControllerStructs';

interface UserProfileSelfActionsMenuProps {
  header: UserHeader;
}

/**
 * Actions menu for when you're viewing your own profile.
 */
export const UserProfileSelfActionsMenu = ({header}: UserProfileSelfActionsMenuProps) => {
  const {visible, openMenu, closeMenu} = useMenu();
  const openPath = useOpenPath();

  const handleHelp = () => {
    closeMenu();
    openPath(AppPaths.userProfileSelfHelp());
  };

  return (
    <AppMenu
      visible={visible}
      onDismiss={closeMenu}
      anchor={<Item title={'Actions'} iconName={AppIcons.menu} onPress={openMenu} />}>
      <UserVCardDownloadMenuItem header={header} closeMenu={closeMenu} />
      <ShareMenuItem contentType={ShareContentType.user} contentID={header.userID} closeMenu={closeMenu} />
      <Menu.Item leadingIcon={AppIcons.help} title={'Help'} onPress={handleHelp} />
    </AppMenu>
  );
};
