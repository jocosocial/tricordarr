import {useMemo} from 'react';

import {useFormFactor} from '#src/Context/Contexts/FormFactorContext';
import {getShellLayout, type ShellLayout} from '#src/Libraries/Layout/ShellLayout';

/**
 * Shell-level layout decisions derived from the form factor. See getShellLayout.
 */
export const useShellLayout = (): ShellLayout => {
  const {widthClass, isTabletDevice} = useFormFactor();
  return useMemo(() => getShellLayout({widthClass, isTabletDevice}), [widthClass, isTabletDevice]);
};
