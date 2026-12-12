import {useFormFactor} from '#src/Context/Contexts/FormFactorContext';
import {getShellLayout, type NavChrome} from '#src/Libraries/Layout/ShellLayout';

/**
 * Just the navigation chrome decision. For code that sits inside ShellProvider's own state (DrawerProvider), where
 * useShellLayout would read the context it is providing.
 */
export const useNavChrome = (): NavChrome => {
  const {widthClass, isTabletDevice} = useFormFactor();
  return getShellLayout({widthClass, isTabletDevice}).navChrome;
};
