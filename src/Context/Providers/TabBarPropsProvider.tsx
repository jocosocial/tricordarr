import React, {type PropsWithChildren, useMemo, useState} from 'react';

import {type PublishedTabBarProps, TabBarPropsContext} from '#src/Context/Contexts/TabBarPropsContext';

/**
 * Holds the tab navigator's published props (see TabBarPropsContext). Sits above DrawerProvider so the modal drawer
 * can read them.
 */
export const TabBarPropsProvider = ({children}: PropsWithChildren) => {
  const [tabBarProps, setTabBarProps] = useState<PublishedTabBarProps | undefined>(undefined);
  const value = useMemo(() => ({tabBarProps, setTabBarProps}), [tabBarProps]);
  return <TabBarPropsContext.Provider value={value}>{children}</TabBarPropsContext.Provider>;
};
