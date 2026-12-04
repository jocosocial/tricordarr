import React from 'react';
import {Divider, Menu} from 'react-native-paper';
import {Item} from 'react-navigation-header-buttons';

import {AppMenu} from '#src/Components/Menus/AppMenu';
import {usePreRegistration} from '#src/Context/Contexts/PreRegistrationContext';
import {AppIcons} from '#src/Enums/Icons';
import {useMenu} from '#src/Hooks/Menu/useMenu';
import {CommonStackComponents} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {LfgStackComponents, useLFGStackNavigation} from '#src/Navigation/Stacks/Lfg/LfgStackComponents';
import type {LfgListEndpoint} from '#src/Types';

interface LfgListActionsMenuProps {
  endpoint: LfgListEndpoint;
}

export const LfgListActionsMenu = ({endpoint}: LfgListActionsMenuProps) => {
  const {visible, openMenu, closeMenu} = useMenu();
  const navigation = useLFGStackNavigation();
  const {preRegistrationMode} = usePreRegistration();

  const menuAnchor = <Item title={'Schedule Options'} iconName={AppIcons.menu} onPress={openMenu} />;

  return (
    <AppMenu visible={visible} onDismiss={closeMenu} anchor={menuAnchor}>
      {/* Former LFGs aren't available to pre-registration users. */}
      {endpoint !== 'former' && !preRegistrationMode && (
        <>
          <Menu.Item
            leadingIcon={AppIcons.lfgFormer}
            title={'Former LFGs'}
            onPress={() => navigation.push(LfgStackComponents.lfgListScreen, {endpoint: 'former'})}
          />
          <Divider bold={true} />
        </>
      )}
      <Menu.Item
        leadingIcon={AppIcons.settings}
        title={'Settings'}
        onPress={() => navigation.push(CommonStackComponents.lfgSettingsScreen)}
      />
      <Menu.Item
        leadingIcon={AppIcons.help}
        title={'Help'}
        onPress={() => navigation.push(CommonStackComponents.lfgHelpScreen)}
      />
    </AppMenu>
  );
};
