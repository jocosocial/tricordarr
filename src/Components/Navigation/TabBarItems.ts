import type {BottomTabBarProps} from '@react-navigation/bottom-tabs';
import type {NavigationRoute, ParamListBase} from '@react-navigation/native';
import type {ReactNode} from 'react';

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

/** Tabs the navigator registers for navigation only. They never get an entry in either chrome. */
const HIDDEN_TABS: readonly string[] = [BottomTabComponents.moreTab];

/** Whether a tab route is drawn in the chrome. The More tab hosts drawer destinations and is never drawn. */
export const isVisibleTab = (routeName: string): boolean => !HIDDEN_TABS.includes(routeName);

/**
 * The visible tabs from the tab bar props, in navigator order. Label is the `tabBarLabel`, else the `title`, else the
 * route name.
 */
export const getTabBarItems = ({state, descriptors}: Pick<BottomTabBarProps, 'state' | 'descriptors'>): TabBarItem[] =>
  state.routes
    .filter(route => isVisibleTab(route.name))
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
