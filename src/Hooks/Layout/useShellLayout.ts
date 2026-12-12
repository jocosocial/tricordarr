import {useMemo} from 'react';

import {useDrawer} from '#src/Context/Contexts/DrawerContext';
import {useFormFactor} from '#src/Context/Contexts/FormFactorContext';
import {getShellLayout, type ShellLayoutState} from '#src/Libraries/Layout/ShellLayout';

/**
 * Shell-level layout decisions derived from the form factor (see getShellLayout), plus the persisted
 * `railExpanded` toggle from the DrawerProvider. Outside a ShellProvider the rail reads as collapsed.
 */
export const useShellLayout = (): ShellLayoutState => {
  const {widthClass, isTabletDevice} = useFormFactor();
  const {railExpanded} = useDrawer();
  return useMemo(
    () => ({...getShellLayout({widthClass, isTabletDevice}), railExpanded: railExpanded ?? false}),
    [widthClass, isTabletDevice, railExpanded],
  );
};
