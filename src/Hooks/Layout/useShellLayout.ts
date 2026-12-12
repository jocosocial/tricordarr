import {useContext, useMemo} from 'react';

import {useDrawer} from '#src/Context/Contexts/DrawerContext';
import {FormFactorContext} from '#src/Context/Contexts/FormFactorContext';
import {getShellLayout, type ShellLayoutState} from '#src/Libraries/Layout/ShellLayout';

/**
 * Shell-level layout decisions derived from the form factor (see getShellLayout), plus the persisted
 * `railExpanded` toggle from the DrawerProvider. Outside a ShellProvider the rail reads as collapsed. The shell belongs
 * to the window, so this reads the window's form factor even inside a contained surface (sheet, menu).
 */
export const useShellLayout = (): ShellLayoutState => {
  const {widthClass, isTabletDevice} = useContext(FormFactorContext);
  const {railExpanded} = useDrawer();
  return useMemo(
    () => ({...getShellLayout({widthClass, isTabletDevice}), railExpanded: railExpanded ?? false}),
    [widthClass, isTabletDevice, railExpanded],
  );
};
