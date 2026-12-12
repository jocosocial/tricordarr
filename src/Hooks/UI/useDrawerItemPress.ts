import {useCallback} from 'react';

import {useDrawer} from '#src/Context/Contexts/DrawerContext';
import {useNavChrome} from '#src/Hooks/Layout/useNavChrome';
import {useOpenExternalUrl} from '#src/Hooks/UI/useOpenExternalUrl';
import type {DrawerItem} from '#src/Libraries/Drawer/DrawerSections';
import {appSiteUrl} from '#src/Libraries/UrlParser';

/**
 * Returns the press handler for a drawer row. Every row opens through its URL on both chromes, so a destination
 * pushes onto Today's stack exactly as it does from the modal drawer. With a rail the overlay closes first. The
 * Twitarr Web UI opens a fresh timestamped site URL instead of a deep link.
 */
export const useDrawerItemPress = () => {
  const openUrl = useOpenExternalUrl();
  const navChrome = useNavChrome();
  const {setRailExpanded} = useDrawer();

  return useCallback(
    (item: DrawerItem) => {
      if (navChrome === 'rail') {
        setRailExpanded(false);
      }
      openUrl(item.kind === 'site' ? appSiteUrl() : (item.url ?? ''));
    },
    [navChrome, openUrl, setRailExpanded],
  );
};
