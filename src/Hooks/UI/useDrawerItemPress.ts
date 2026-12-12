import {useCallback} from 'react';

import {useDrawer} from '#src/Context/Contexts/DrawerContext';
import {useNavChrome} from '#src/Hooks/Layout/useNavChrome';
import {useDrawerTabs} from '#src/Hooks/UI/useDrawerTabs';
import {useOpenExternalUrl} from '#src/Hooks/UI/useOpenExternalUrl';
import {useOpenMoreTarget} from '#src/Hooks/UI/useOpenMoreTarget';
import type {DrawerItem} from '#src/Libraries/Drawer/DrawerSections';
import {navChromeUsesMoreTab} from '#src/Libraries/Layout/ShellLayout';
import {appSiteUrl} from '#src/Libraries/UrlParser';

/**
 * Returns the press handler for a drawer row. On compact a destination opens through its deep link, which pushes onto
 * Today's stack. On a tablet chrome (rail or drawer) a destination with a More tab target opens there instead
 * (useOpenMoreTarget), as a top-level place that highlights its row. A Main row (a tab) uses tab semantics
 * (useRailTabPress). The modal drawer closes first on the drawer chrome (a tab press that scrolls to top or pops
 * changes no navigation state to close it for us). The docked rail stays as it is: navigating never collapses it. The
 * Twitarr Web UI opens a fresh timestamped site URL and Lighter its root-stack screen, on every chrome.
 */
export const useDrawerItemPress = () => {
  const openUrl = useOpenExternalUrl();
  const navChrome = useNavChrome();
  const {setDrawerOpen} = useDrawer();
  const {pressTab} = useDrawerTabs();
  const openMoreTarget = useOpenMoreTarget();

  return useCallback(
    (item: DrawerItem) => {
      if (navChrome === 'drawer') {
        setDrawerOpen(false);
      }
      if (item.kind === 'tab') {
        if (item.tabRoute) {
          pressTab(item.tabRoute);
        }
        return;
      }
      if (item.kind === 'destination' && item.target && navChromeUsesMoreTab(navChrome)) {
        openMoreTarget(item.target);
        return;
      }
      openUrl(item.kind === 'site' ? appSiteUrl() : (item.url ?? ''));
    },
    [navChrome, openMoreTarget, openUrl, pressTab, setDrawerOpen],
  );
};
