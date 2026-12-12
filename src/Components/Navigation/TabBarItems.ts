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
 * Tabs the tab navigator holds but no bar or rail ever lists: the More tab, which hosts the drawer destinations on
 * tablet chromes and is reached through the drawer rows instead (Layout.md section 7.2).
 */
const HIDDEN_TAB_ROUTES: string[] = [BottomTabComponents.moreTab];

/** Whether a tab route is one a bar or rail lists. */
export const isTabRouteVisible = (routeName: string): boolean => !HIDDEN_TAB_ROUTES.includes(routeName);

/**
 * The tab navigator's state without the hidden tabs, for a bar that draws every route of the state it is given. The
 * index is the focused visible tab, or 0 while a hidden tab has focus (the More tab on a chrome flip, for the one frame
 * before it is left), so a bar never indexes a route it does not have.
 */
export const getVisibleTabState = <S extends {index: number; routes: {key: string; name: string}[]}>(state: S): S => {
  const routes = state.routes.filter(route => isTabRouteVisible(route.name));
  const focusedKey = state.routes[state.index]?.key;
  return {
    ...state,
    routes,
    index: Math.max(
      0,
      routes.findIndex(route => route.key === focusedKey),
    ),
  };
};

/**
 * The tabs from the tab bar props, in navigator order, without the hidden More tab. Label is the `tabBarLabel`, else
 * the `title`, else the route name.
 */
export const getTabBarItems = ({state, descriptors}: Pick<BottomTabBarProps, 'state' | 'descriptors'>): TabBarItem[] =>
  state.routes
    .filter(route => isTabRouteVisible(route.name))
    .map(route => {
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
