import type {BottomTabBarProps} from '@react-navigation/bottom-tabs';
import type {NavigationRoute, ParamListBase} from '@react-navigation/native';
import type {ReactNode} from 'react';

import {AppIcons} from '#src/Enums/Icons';
import {ChatStackScreenComponents} from '#src/Navigation/Stacks/Chat/ChatStackComponents';
import {CommonStackComponents} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {ForumStackComponents} from '#src/Navigation/Stacks/Forum/ForumStackComponents';
import {LfgStackComponents} from '#src/Navigation/Stacks/Lfg/LfgStackComponents';
import {MainStackComponents} from '#src/Navigation/Stacks/Main/MainStackComponents';
import {BottomTabComponents} from '#src/Navigation/Tabs/Bottom/BottomTabComponents';

/**
 * One entry of the tab navigator as the bottom bar and the rail both draw it. They share these so a label, icon or
 * badge cannot differ between the chromes.
 */
export interface TabBarItem {
  route: NavigationRoute<ParamListBase, string>;
  label: string;
  badge?: string | number;
  focused: boolean;
  renderIcon: (focused: boolean, color: string) => ReactNode;
}

/**
 * The tabs from the tab bar props, in navigator order. Label is the `tabBarLabel`, else the `title`, else the
 * route name.
 */
export const getTabBarItems = ({state, descriptors}: Pick<BottomTabBarProps, 'state' | 'descriptors'>): TabBarItem[] =>
  state.routes.map(route => {
    const {options} = descriptors[route.key];
    const label =
      typeof options.tabBarLabel === 'string'
        ? options.tabBarLabel
        : typeof options.title === 'string'
          ? options.title
          : route.name;
    return {
      route,
      label,
      badge: options.tabBarBadge,
      focused: state.routes[state.index]?.key === route.key,
      renderIcon: (focused, color) => options.tabBarIcon?.({focused, color, size: 24}) ?? null,
    };
  });

/**
 * The icon of each tab, inactive and active, by route name. One list so the bottom bar and the drawer's Main section
 * cannot disagree.
 */
export const TAB_ICONS: Record<string, {inactive: string; active: string}> = {
  [BottomTabComponents.homeTab]: {inactive: AppIcons.home, active: AppIcons.homeActive},
  [BottomTabComponents.forumsTab]: {inactive: AppIcons.forum, active: AppIcons.forumActive},
  [BottomTabComponents.seamailTab]: {inactive: AppIcons.seamail, active: AppIcons.seamailActive},
  [BottomTabComponents.lfgTab]: {inactive: AppIcons.lfg, active: AppIcons.lfgActive},
  [BottomTabComponents.scheduleTab]: {inactive: AppIcons.events, active: AppIcons.eventsActive},
};

/**
 * The root screen of each tab's stack, which a rail tap on the focused tab asks to scroll to the top
 * (`useScrollToTopIntent`). A root that does not consume the intent ignores it.
 */
export const TAB_ROOT_SCREENS: Record<string, string> = {
  [BottomTabComponents.homeTab]: MainStackComponents.mainScreen,
  [BottomTabComponents.forumsTab]: ForumStackComponents.forumCategoriesScreen,
  [BottomTabComponents.seamailTab]: ChatStackScreenComponents.seamailListScreen,
  [BottomTabComponents.lfgTab]: LfgStackComponents.lfgListScreen,
  [BottomTabComponents.scheduleTab]: CommonStackComponents.scheduleDayScreen,
};
