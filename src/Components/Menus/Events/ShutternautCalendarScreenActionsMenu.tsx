import React from 'react';
import {Menu} from 'react-native-paper';
import {Item} from 'react-navigation-header-buttons';

import {AppMenu} from '#src/Components/Menus/AppMenu';
import {ReloadMenuItem} from '#src/Components/Menus/Items/ReloadMenuItem';
import {useOobe} from '#src/Context/Contexts/OobeContext';
import {AppIcons} from '#src/Enums/Icons';
import {useMenu} from '#src/Hooks/Menu/useMenu';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {CommonStackComponents, useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';

interface ShutternautCalendarScreenActionsMenuProps {
  onRefresh: () => void;
}

/**
 * Actions menu for the Shutternaut Calendar.
 */
export const ShutternautCalendarScreenActionsMenu = ({onRefresh}: ShutternautCalendarScreenActionsMenuProps) => {
  const {visible, openMenu, closeMenu} = useMenu();
  const navigation = useCommonStack();
  const openPath = useOpenPath();
  const {oobeCompleted} = useOobe();

  const menuAnchor = <Item title={'Actions'} iconName={AppIcons.menu} onPress={openMenu} />;

  return (
    <AppMenu visible={visible} onDismiss={closeMenu} anchor={menuAnchor}>
      <ReloadMenuItem closeMenu={closeMenu} onReload={onRefresh} />
      <Menu.Item
        title={'Settings'}
        leadingIcon={AppIcons.settings}
        onPress={() => navigation.push(CommonStackComponents.eventSettingsScreen)}
        disabled={!oobeCompleted}
      />
      <Menu.Item title={'Help'} leadingIcon={AppIcons.help} onPress={() => openPath(AppPaths.shutternautHelp())} />
    </AppMenu>
  );
};
