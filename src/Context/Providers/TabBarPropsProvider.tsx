import React, {type PropsWithChildren, useCallback, useMemo, useRef, useState} from 'react';

import {
  type PublishedTabBarProps,
  TabBarPropsContext,
  TabBarPropsRefContext,
} from '#src/Context/Contexts/TabBarPropsContext';

/**
 * Holds the tab navigator's published props (see TabBarPropsContext). Sits above DrawerProvider so the modal drawer
 * can read them. The same props are also kept in a ref (`TabBarPropsRefContext`), updated as they are published, for
 * the callers that only need them when they act.
 */
export const TabBarPropsProvider = ({children}: PropsWithChildren) => {
  const [tabBarProps, setTabBarPropsState] = useState<PublishedTabBarProps | undefined>(undefined);
  const propsRef = useRef<PublishedTabBarProps | undefined>(undefined);
  const setTabBarProps = useCallback((props: PublishedTabBarProps | undefined) => {
    propsRef.current = props;
    setTabBarPropsState(props);
  }, []);
  const value = useMemo(() => ({tabBarProps, setTabBarProps}), [tabBarProps, setTabBarProps]);
  return (
    <TabBarPropsRefContext.Provider value={propsRef}>
      <TabBarPropsContext.Provider value={value}>{children}</TabBarPropsContext.Provider>
    </TabBarPropsRefContext.Provider>
  );
};
