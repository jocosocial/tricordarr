import React, {type PropsWithChildren, useMemo, useSyncExternalStore} from 'react';

import {FormFactorContext} from '#src/Context/Contexts/FormFactorContext';
import {createFormFactor, decodeFormFactorKey} from '#src/Libraries/Layout/FormFactor';
import {getFormFactorKey, subscribeToWindowSize} from '#src/Libraries/Layout/WindowSize';

/**
 * Publishes the window width class (compact / medium / expanded) and related form factor flags.
 * Non-tablets are always compact. It subscribes to an external store whose snapshot is the class, orientation and
 * tablet flag only, so Split View, Slide Over, rotation, Android freeform resize and a foldable unfolding are all
 * reflected, but a height-only change (the keyboard) or a
 * resize that stays in the same class re-renders nothing. Must sit above StyleProvider and the navigators.
 */
export const FormFactorProvider = ({children}: PropsWithChildren) => {
  const key = useSyncExternalStore(subscribeToWindowSize, getFormFactorKey);
  const contextValue = useMemo(() => createFormFactor(decodeFormFactorKey(key)), [key]);

  return <FormFactorContext.Provider value={contextValue}>{children}</FormFactorContext.Provider>;
};
