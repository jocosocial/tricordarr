import React, {type PropsWithChildren, useMemo, useSyncExternalStore} from 'react';
import DeviceInfo from 'react-native-device-info';

import {FormFactorContext} from '#src/Context/Contexts/FormFactorContext';
import {createFormFactor, decodeFormFactorKey} from '#src/Libraries/Layout/FormFactor';
import {getFormFactorKey, subscribeToWindowSize} from '#src/Libraries/Layout/WindowSize';

// Static for the life of the process.
const isTabletDevice = DeviceInfo.isTablet();

/**
 * Publishes the window width class (compact / medium / expanded) and related form factor flags.
 * It subscribes to an external store whose snapshot is the class and orientation only, so Split View, Slide
 * Over, rotation and Android freeform resize are all reflected, but a height-only change (the keyboard) or a
 * resize that stays in the same class re-renders nothing. Must sit above StyleProvider and the navigators.
 */
export const FormFactorProvider = ({children}: PropsWithChildren) => {
  const key = useSyncExternalStore(subscribeToWindowSize, getFormFactorKey);
  const contextValue = useMemo(() => createFormFactor({...decodeFormFactorKey(key), isTabletDevice}), [key]);

  return <FormFactorContext.Provider value={contextValue}>{children}</FormFactorContext.Provider>;
};
