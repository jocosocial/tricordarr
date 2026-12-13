import {useCallback, useMemo} from 'react';

import {getTabBarItems, TAB_ICONS} from '#src/Components/Navigation/TabBarItems';
import {useTabBarProps} from '#src/Context/Contexts/TabBarPropsContext';
import {useRailTabPress} from '#src/Hooks/UI/useRailTabPress';
import type {DrawerTabInput} from '#src/Libraries/Drawer/DrawerSections';
import {getMoreTabStatus} from '#src/Libraries/Drawer/MoreTab';

/**
 * The five tabs for the drawer's Main section, and the handler that presses one by route name. Also `moreRoot`: the
 * destination at the root of the More stack while the hidden More tab is focused, which draws its drawer row active.
 * All come from the props the tab bar publishes (TabBarPropsContext), so they are empty on the bottom bar chrome and
 * before the tab navigator mounts.
 */
export const useDrawerTabs = () => {
  const {tabBarProps} = useTabBarProps();
  const items = useMemo(() => (tabBarProps ? getTabBarItems(tabBarProps) : []), [tabBarProps]);
  const onTabPress = useRailTabPress(tabBarProps);

  const tabs = useMemo<DrawerTabInput[]>(
    () =>
      items.map(item => {
        const icons = TAB_ICONS[item.route.name];
        return {
          routeName: item.route.name,
          label: item.label,
          icon: item.focused ? icons.active : icons.inactive,
          badge: Number(item.badge) || undefined,
          focused: item.focused,
        };
      }),
    [items],
  );

  const moreRoot = useMemo(() => {
    const status = getMoreTabStatus(tabBarProps?.state);
    return status.focused ? status.root : undefined;
  }, [tabBarProps?.state]);

  const pressTab = useCallback(
    (routeName: string) => {
      const item = items.find(candidate => candidate.route.name === routeName);
      if (item) {
        onTabPress(item);
      }
    },
    [items, onTabPress],
  );

  return {tabs, pressTab, moreRoot};
};
