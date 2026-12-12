import DeviceInfo from 'react-native-device-info';

import {getWidthClass} from '#src/Libraries/Layout/FormFactor';
import {getShellLayout, type NavChrome} from '#src/Libraries/Layout/ShellLayout';
import {getWindowWidth} from '#src/Libraries/Layout/WindowSize';

// Static for the life of the process, like FormFactorProvider's copy.
const isTabletDevice = DeviceInfo.isTablet();

/**
 * The navigation chrome right now, for code that runs outside React (the linking config, link handlers) and so cannot
 * read `useNavChrome`. It reads the same inputs, the window width and the device, at the moment it is called, so Split
 * View and rotation are reflected and it works before any provider has rendered (a cold-start link).
 */
export const getCurrentNavChrome = (): NavChrome =>
  getShellLayout({widthClass: getWidthClass(getWindowWidth()), isTabletDevice}).navChrome;
