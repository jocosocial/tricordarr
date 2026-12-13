import type {BottomTabBarProps} from '@react-navigation/bottom-tabs';
import {createContext, useContext} from 'react';

/** What the drawer needs from the tab navigator to list and switch tabs from outside it. */
export type PublishedTabBarProps = Pick<BottomTabBarProps, 'navigation' | 'state' | 'descriptors'>;

interface TabBarPropsContextType {
  /** The tab navigator's current props. Undefined until it mounts. */
  tabBarProps: PublishedTabBarProps | undefined;
  setTabBarProps: (props: PublishedTabBarProps | undefined) => void;
}

/**
 * The drawer lives above the navigators, so it cannot read the tab navigator's state or descriptors. The tab bar
 * publishes them here for the drawer's Main section, its active destination row and opening destinations. Kept apart
 * from DrawerContext so a tab change does not re-render every drawer consumer.
 */
export const TabBarPropsContext = createContext<TabBarPropsContextType>({
  tabBarProps: undefined,
  setTabBarProps: () => {},
});

/** The tab navigator's published props, and the setter the tab bar publishes them with. */
export const useTabBarProps = () => useContext(TabBarPropsContext);
