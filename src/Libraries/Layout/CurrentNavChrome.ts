import {clampWidthClass, getWidthClass} from '#src/Libraries/Layout/FormFactor';
import {getShellLayout, type NavChrome} from '#src/Libraries/Layout/ShellLayout';
import {getIsTabletDevice, getWindowWidth} from '#src/Libraries/Layout/WindowSize';

/**
 * The navigation chrome right now, for code that runs outside React (the linking config, link handlers) and so cannot
 * read `useNavChrome`. It reads the same inputs as the form factor, the window width and whether the device is a tablet
 * (clamped the same way), at the moment it is called, so Split View, rotation and a foldable unfolding are reflected
 * and it works before any provider has rendered (a cold-start link).
 */
export const getCurrentNavChrome = (): NavChrome => {
  const isTabletDevice = getIsTabletDevice();
  return getShellLayout({widthClass: clampWidthClass(getWidthClass(getWindowWidth()), isTabletDevice), isTabletDevice})
    .navChrome;
};
