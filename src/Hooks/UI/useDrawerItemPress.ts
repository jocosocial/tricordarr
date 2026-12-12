import {useCallback} from 'react';

import {useDrawer} from '#src/Context/Contexts/DrawerContext';
import {useNavChrome} from '#src/Hooks/Layout/useNavChrome';
import {useDrawerTabs} from '#src/Hooks/UI/useDrawerTabs';
import {useOpenExternalUrl} from '#src/Hooks/UI/useOpenExternalUrl';
import type {DrawerItem} from '#src/Libraries/Drawer/DrawerSections';
import {appSiteUrl} from '#src/Libraries/UrlParser';

/**
 * Returns the press handler for a drawer row. Every destination opens through its URL on every chrome, so it pushes
 * onto Today's stack exactly as it does from the modal drawer. A Main row (a tab) uses tab semantics instead
 * (useRailTabPress). The surface the row is in closes first: the overlay on the rail, the modal drawer on the drawer
 * chrome (a tab press that scrolls to top or pops changes no navigation state to close it for us). The Twitarr Web UI
 * opens a fresh timestamped site URL instead of a deep link.
 */
export const useDrawerItemPress = () => {
  const openUrl = useOpenExternalUrl();
  const navChrome = useNavChrome();
  const {setRailExpanded, setDrawerOpen} = useDrawer();
  const {pressTab} = useDrawerTabs();

  return useCallback(
    (item: DrawerItem) => {
      if (navChrome === 'rail') {
        setRailExpanded(false);
      } else if (navChrome === 'drawer') {
        setDrawerOpen(false);
      }
      if (item.kind === 'tab') {
        if (item.tabRoute) {
          pressTab(item.tabRoute);
        }
        return;
      }
      openUrl(item.kind === 'site' ? appSiteUrl() : (item.url ?? ''));
    },
    [navChrome, openUrl, pressTab, setDrawerOpen, setRailExpanded],
  );
};
