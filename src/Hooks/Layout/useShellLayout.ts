import {useContext, useMemo} from 'react';

import {FormFactorContext} from '#src/Context/Contexts/FormFactorContext';
import {getShellLayout, type ShellLayout} from '#src/Libraries/Layout/ShellLayout';

/**
 * Shell-level layout decisions derived from the form factor (see getShellLayout). The shell belongs to the window, so
 * this reads the window's form factor even inside a contained surface (sheet, menu).
 */
export const useShellLayout = (): ShellLayout => {
  const {widthClass, isTabletDevice} = useContext(FormFactorContext);
  return useMemo(() => getShellLayout({widthClass, isTabletDevice}), [widthClass, isTabletDevice]);
};
