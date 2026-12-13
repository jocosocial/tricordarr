import {useContext} from 'react';

import {FormFactorContext} from '#src/Context/Contexts/FormFactorContext';
import {getShellLayout, type NavChrome} from '#src/Libraries/Layout/ShellLayout';

/**
 * Just the navigation chrome decision. For code that sits inside ShellProvider's own state (DrawerProvider), where
 * useShellLayout would read the context it is providing. The chrome belongs to the window, so this reads the window's
 * form factor and ignores any contained surface (sheet, menu) the caller is rendered in.
 */
export const useNavChrome = (): NavChrome => {
  const {widthClass, isTabletDevice} = useContext(FormFactorContext);
  return getShellLayout({widthClass, isTabletDevice}).navChrome;
};
