import React from 'react';
import {Menu} from 'react-native-paper';
import {Item} from 'react-navigation-header-buttons';

import {AppMenu} from '#src/Components/Menus/AppMenu';
import {ReloadMenuItem} from '#src/Components/Menus/Items/ReloadMenuItem';
import {AppIcons} from '#src/Enums/Icons';
import {useMenu} from '#src/Hooks/Menu/useMenu';
import {CommonStackComponents, useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';

interface CommunitySupportReportsActionsMenuProps {
  onReload: () => void;
}

/**
 * Three-dots menu for the Community Support report list: Reload and Help.
 */
export const CommunitySupportReportsActionsMenu = ({onReload}: CommunitySupportReportsActionsMenuProps) => {
  const {visible, openMenu, closeMenu} = useMenu();
  const navigation = useCommonStack();

  const menuAnchor = <Item title={'Report Options'} iconName={AppIcons.menu} onPress={openMenu} />;

  return (
    <AppMenu visible={visible} onDismiss={closeMenu} anchor={menuAnchor}>
      <ReloadMenuItem closeMenu={closeMenu} onReload={onReload} />
      <Menu.Item
        leadingIcon={AppIcons.help}
        title={'Help'}
        onPress={() => navigation.push(CommonStackComponents.communitySupportHelpScreen)}
      />
    </AppMenu>
  );
};
