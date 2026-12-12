import {useCallback} from 'react';

import {useDrawer} from '#src/Context/Contexts/DrawerContext';
import {useNavChrome} from '#src/Hooks/Layout/useNavChrome';
import {useOpenExternalUrl} from '#src/Hooks/UI/useOpenExternalUrl';
import type {DrawerItem} from '#src/Libraries/Drawer/DrawerSections';
import {openMoreDestination} from '#src/Libraries/NavigationRef';
import {appSiteUrl} from '#src/Libraries/UrlParser';

/**
 * Returns the press handler for a drawer row. On compact every row opens through its URL, as the modal drawer
 * always has. With a rail, a destination row opens in the hidden More tab (replacing its stack, so switching
 * between destinations never grows it) and the overlay rail closes. Lighter and the Twitarr Web UI keep opening
 * through their URLs on both chromes.
 */
export const useDrawerItemPress = () => {
  const openUrl = useOpenExternalUrl();
  const navChrome = useNavChrome();
  const {setRailExpanded} = useDrawer();

  return useCallback(
    (item: DrawerItem) => {
      if (navChrome === 'rail') {
        setRailExpanded(false);
        if (item.kind === 'destination' && item.route) {
          openMoreDestination(item.route);
          return;
        }
      }
      openUrl(item.kind === 'site' ? appSiteUrl() : (item.url ?? ''));
    },
    [navChrome, openUrl, setRailExpanded],
  );
};
