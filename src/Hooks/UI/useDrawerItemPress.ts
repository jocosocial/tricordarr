import {useCallback} from 'react';

import {useDrawerTabs} from '#src/Hooks/UI/useDrawerTabs';
import {useOpenDestination} from '#src/Hooks/UI/useOpenDestination';
import {useOpenExternalUrl} from '#src/Hooks/UI/useOpenExternalUrl';
import type {DrawerItem} from '#src/Libraries/Drawer/DrawerSections';
import {appSiteUrl} from '#src/Libraries/UrlParser';

/**
 * Returns the press handler for a drawer row. A destination opens in its hidden tab on every chrome
 * (useOpenDestination), which also closes the modal drawer through the navigation state change. A Main row (a tab) uses
 * tab semantics (useRailTabPress). The docked rail stays as it is: navigating never collapses it. The Twitarr Web UI
 * opens a fresh timestamped site URL and Lighter its root-stack screen. A destination falls back to its deep link if
 * the tab navigator has not published its props yet.
 */
export const useDrawerItemPress = () => {
  const openUrl = useOpenExternalUrl();
  const {pressTab} = useDrawerTabs();
  const openDestination = useOpenDestination();

  return useCallback(
    (item: DrawerItem) => {
      if (item.kind === 'tab') {
        if (item.tabRoute) {
          pressTab(item.tabRoute);
        }
        return;
      }
      if (item.kind === 'destination' && item.destination && openDestination(item.destination)) {
        return;
      }
      openUrl(item.kind === 'site' ? appSiteUrl() : (item.url ?? ''));
    },
    [openDestination, openUrl, pressTab],
  );
};
