import React from 'react';
import {Menu} from 'react-native-paper';
import {Item} from 'react-navigation-header-buttons';

import {AppMenu} from '#src/Components/Menus/AppMenu';
import {AppIcons} from '#src/Enums/Icons';
import {useMenu} from '#src/Hooks/Menu/useMenu';
import {CommonStackComponents, useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';

interface CommunitySupportReportActionsMenuProps {
  reportID: string;
}

/**
 * Three-dots menu for a Community Support report: Change Status and Help.
 */
export const CommunitySupportReportActionsMenu = ({reportID}: CommunitySupportReportActionsMenuProps) => {
  const {visible, openMenu, closeMenu} = useMenu();
  const navigation = useCommonStack();

  const menuAnchor = <Item title={'Report Actions'} iconName={AppIcons.menu} onPress={openMenu} />;

  return (
    <AppMenu visible={visible} onDismiss={closeMenu} anchor={menuAnchor}>
      <Menu.Item
        leadingIcon={AppIcons.communitySupportReport}
        title={'Change Status'}
        onPress={() => navigation.push(CommonStackComponents.communitySupportReportStatusScreen, {reportID})}
      />
      <Menu.Item
        leadingIcon={AppIcons.help}
        title={'Help'}
        onPress={() => navigation.push(CommonStackComponents.communitySupportHelpScreen)}
      />
    </AppMenu>
  );
};
