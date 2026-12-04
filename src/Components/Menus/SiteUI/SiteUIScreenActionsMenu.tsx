import React, {type Dispatch, type SetStateAction} from 'react';
import {Menu} from 'react-native-paper';
import {Item} from 'react-navigation-header-buttons';

import {AppMenu} from '#src/Components/Menus/AppMenu';
import {ShareMenuItem} from '#src/Components/Menus/Items/ShareMenuItem';
import {AppIcons} from '#src/Enums/Icons';
import {useMenu} from '#src/Hooks/Menu/useMenu';
import {useTwitarrWebview} from '#src/Hooks/UI/useTwitarrWebview';
import {alertClearCookies} from '#src/Libraries/Alerts/SiteUIAlerts';
import {openInBrowser} from '#src/Libraries/Browser';
import {createLogger} from '#src/Libraries/Logger';
import {ShareContentType} from '#src/Libraries/Sharing';
import {CommonStackComponents, useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';

const logger = createLogger('SiteUIScreenActionsMenu.tsx');

interface SiteUIScreenActionsMenuProps {
  onHome: () => void;
  getCurrentUrl: () => string;
  setKey: Dispatch<SetStateAction<string>>;
}

export const SiteUIScreenActionsMenu = ({onHome, getCurrentUrl, setKey}: SiteUIScreenActionsMenuProps) => {
  const {visible, openMenu, closeMenu} = useMenu();
  const commonNavigation = useCommonStack();
  const {clearCookies} = useTwitarrWebview();

  const handleHome = () => {
    closeMenu();
    onHome();
  };

  const handleHelp = () => {
    closeMenu();
    commonNavigation.push(CommonStackComponents.siteUIHelpScreen);
  };

  const handleClear = () => {
    alertClearCookies(async () => {
      await clearCookies();
      setKey(String(Date.now()));
      closeMenu();
    }, closeMenu);
  };

  const handleOpenInBrowser = () => {
    closeMenu();
    const currentUrl = getCurrentUrl();
    openInBrowser(currentUrl).catch(err => {
      logger.error('Failed to open URL in browser:', err);
    });
  };

  return (
    <AppMenu
      visible={visible}
      onDismiss={closeMenu}
      anchor={<Item title={'Actions'} iconName={AppIcons.menu} onPress={openMenu} />}>
      <Menu.Item title={'Home'} leadingIcon={AppIcons.home} onPress={handleHome} />
      <Menu.Item title={'Open in Browser'} leadingIcon={AppIcons.webview} onPress={handleOpenInBrowser} />
      <ShareMenuItem contentType={ShareContentType.siteUI} contentID={getCurrentUrl()} closeMenu={closeMenu} />
      <Menu.Item title={'Clear Cookies'} leadingIcon={AppIcons.close} onPress={handleClear} />
      <Menu.Item title={'Help'} leadingIcon={AppIcons.help} onPress={handleHelp} />
    </AppMenu>
  );
};
