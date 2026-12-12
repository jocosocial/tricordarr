import {useEffect, useState} from 'react';

import {isNavStateAtStackRoot} from '#src/Libraries/Drawer/DrawerSwipe';
import {navigationRef} from '#src/Libraries/NavigationRef';

/**
 * Whether the focused screen is at the root of its stacks (see isNavStateAtStackRoot), kept current from the root
 * navigation container's state events. True before navigation is ready.
 */
export const useAtStackRoot = (): boolean => {
  const [atStackRoot, setAtStackRoot] = useState(true);

  useEffect(() => {
    const update = () => {
      setAtStackRoot(navigationRef.isReady() ? isNavStateAtStackRoot(navigationRef.getRootState()) : true);
    };
    update();
    return navigationRef.addListener('state', update);
  }, []);

  return atStackRoot;
};
