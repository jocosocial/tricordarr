import type {BottomTabBarProps} from '@react-navigation/bottom-tabs';
import {createContext, useContext} from 'react';

/** What the drawer needs from the tab navigator to list and switch tabs from outside it. */
export type PublishedTabBarProps = Pick<BottomTabBarProps, 'navigation' | 'state' | 'descriptors'>;

interface TabBarPropsContextType {
  /** The tab navigator's current props. Undefined until it mounts, and always on the bottom bar chrome (a flip to it withdraws them). */
  tabBarProps: PublishedTabBarProps | undefined;
  setTabBarProps: (props: PublishedTabBarProps | undefined) => void;
}

/**
 * The drawer lives above the navigators, so it cannot read the tab navigator's state or descriptors. On chromes with
 * no bottom bar the tab bar publishes them here for the Main section. Kept apart from DrawerContext so a tab change
 * does not re-render every drawer consumer.
 */
export const TabBarPropsContext = createContext<TabBarPropsContextType>({
  tabBarProps: undefined,
  setTabBarProps: () => {},
});

/** The tab navigator's published props, and the setter the tab bar publishes them with. */
export const useTabBarProps = () => useContext(TabBarPropsContext);
