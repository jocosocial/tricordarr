import React from 'react';
import {Divider, Menu} from 'react-native-paper';
import {Item} from 'react-navigation-header-buttons';

import {AppMenu} from '#src/Components/Menus/AppMenu';
import {usePreRegistration} from '#src/Context/Contexts/PreRegistrationContext';
import {AppIcons} from '#src/Enums/Icons';
import {useMenu} from '#src/Hooks/Menu/useMenu';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {CommonStackComponents, useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import type {LfgListEndpoint} from '#src/Types';

interface LfgListActionsMenuProps {
  endpoint: LfgListEndpoint;
}

/**
 * The three-dots menu of the LFG list screen.
 */
export const LfgListActionsMenu = ({endpoint}: LfgListActionsMenuProps) => {
  const {visible, openMenu, closeMenu} = useMenu();
  const navigation = useCommonStack();
  const openPath = useOpenPath();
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
            onPress={() => openPath(AppPaths.lfgList('former'))}
          />
          <Divider bold={true} />
        </>
      )}
      <Menu.Item
        leadingIcon={AppIcons.settings}
        title={'Settings'}
        onPress={() => navigation.push(CommonStackComponents.lfgSettingsScreen)}
      />
      <Menu.Item leadingIcon={AppIcons.help} title={'Help'} onPress={() => openPath(AppPaths.lfgHelp())} />
    </AppMenu>
  );
};
