import React from 'react';
import {Divider, Menu} from 'react-native-paper';
import {Item} from 'react-navigation-header-buttons';

import {AppMenu} from '#src/Components/Menus/AppMenu';
import {AppIcons} from '#src/Enums/Icons';
import {useMenu} from '#src/Hooks/Menu/useMenu';
import {useOpenDestination} from '#src/Hooks/UI/useOpenDestination';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {CommonStackComponents, useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';

export const UserDirectoryScreenActionsMenu = () => {
  const {visible, openMenu, closeMenu} = useMenu();
  const commonNavigation = useCommonStack();
  const openPath = useOpenPath();
  const openDestination = useOpenDestination();

  // Favorite Users is a destination with a tab of its own. The menu stays mounted on this screen's tab, so it closes.
  const handleFavorites = () => {
    closeMenu();
    openDestination('favorites');
  };

  return (
    <AppMenu
      visible={visible}
      anchor={<Item title={'Actions'} iconName={AppIcons.menu} onPress={openMenu} />}
      onDismiss={closeMenu}>
      <Menu.Item title={'Favorite Users'} leadingIcon={AppIcons.userFavorite} onPress={handleFavorites} />
      <Menu.Item
        title={'Muted Users'}
        leadingIcon={AppIcons.mute}
        onPress={() => commonNavigation.push(CommonStackComponents.usersListScreen, {mode: 'mute'})}
      />
      <Menu.Item
        title={'Blocked Users'}
        leadingIcon={AppIcons.block}
        onPress={() => commonNavigation.push(CommonStackComponents.usersListScreen, {mode: 'block'})}
      />
      <Divider bold={true} />
      <Menu.Item title={'Help'} leadingIcon={AppIcons.help} onPress={() => openPath(AppPaths.userDirectoryHelp())} />
    </AppMenu>
  );
};
