import React, {useCallback} from 'react';
import {Menu} from 'react-native-paper';
import {Item} from 'react-navigation-header-buttons';

import {AppMenu} from '#src/Components/Menus/AppMenu';
import {AppIcons} from '#src/Enums/Icons';
import {useMenu} from '#src/Hooks/Menu/useMenu';
import {useServerProfile} from '#src/Hooks/Server/useServerProfile';
import {useOpenExternalUrl} from '#src/Hooks/UI/useOpenExternalUrl';
import {CommonStackComponents, useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';

export const ScheduleImportScreenActionsMenu = () => {
  const {visible, openMenu, closeMenu} = useMenu();
  const serverProfile = useServerProfile();
  const openUrl = useOpenExternalUrl('Unable to open Sched in your browser.');
  const commonNavigation = useCommonStack();

  const handleOpenInBrowser = useCallback(() => {
    closeMenu();
    openUrl(serverProfile.schedBaseUrl);
  }, [serverProfile.schedBaseUrl, closeMenu, openUrl]);

  const handleCruiseSettings = useCallback(() => {
    closeMenu();
    commonNavigation.push(CommonStackComponents.cruiseSettingsScreen);
  }, [closeMenu, commonNavigation]);

  const handleHelp = useCallback(() => {
    closeMenu();
    commonNavigation.push(CommonStackComponents.scheduleImportHelpScreen);
  }, [closeMenu, commonNavigation]);

  const menuAnchor = <Item title={'Actions'} iconName={AppIcons.menu} onPress={openMenu} />;

  return (
    <AppMenu visible={visible} onDismiss={closeMenu} anchor={menuAnchor}>
      <Menu.Item title={'Open in Browser'} leadingIcon={AppIcons.webview} onPress={handleOpenInBrowser} />
      <Menu.Item title={'Cruise Settings'} leadingIcon={AppIcons.settings} onPress={handleCruiseSettings} />
      <Menu.Item title={'Help'} leadingIcon={AppIcons.help} onPress={handleHelp} />
    </AppMenu>
  );
};
