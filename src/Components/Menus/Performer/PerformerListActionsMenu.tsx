import React from 'react';
import {View} from 'react-native';
import {Divider, Menu} from 'react-native-paper';
import {Item} from 'react-navigation-header-buttons';

import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {AppMenu} from '#src/Components/Menus/AppMenu';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {AppIcons} from '#src/Enums/Icons';
import {useMenu} from '#src/Hooks/Menu/useMenu';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {CommonStackComponents, useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';

export const PerformerListActionsMenu = () => {
  const {visible, openMenu, closeMenu} = useMenu();
  const {hasTwitarrTeam} = usePrivilege();
  const navigation = useCommonStack();
  const openPath = useOpenPath();

  if (hasTwitarrTeam) {
    return (
      <AppMenu
        visible={visible}
        onDismiss={closeMenu}
        anchor={<Item title={'Actions'} iconName={AppIcons.menu} onPress={openMenu} />}>
        <Menu.Item
          title={'Add Performer'}
          leadingIcon={AppIcons.twitarrteam}
          onPress={() => {
            navigation.push(CommonStackComponents.siteUIScreen, {
              resource: 'performer/add',
              admin: true,
            });
            closeMenu();
          }}
        />
        <Divider bold={true} />
        <Menu.Item
          title={'Help'}
          leadingIcon={AppIcons.help}
          onPress={() => {
            closeMenu();
            openPath(AppPaths.performerHelp());
          }}
        />
      </AppMenu>
    );
  }

  return (
    <View>
      <MaterialHeaderButtons>
        <Item title={'Help'} iconName={AppIcons.help} onPress={() => openPath(AppPaths.performerHelp())} />
      </MaterialHeaderButtons>
    </View>
  );
};
