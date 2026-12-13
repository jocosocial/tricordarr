import {Dimensions, Platform} from 'react-native';
import DeviceInfo from 'react-native-device-info';

import {encodeFormFactorKey, getWidthClass} from '#src/Libraries/Layout/FormFactor';
import {isTabletDevice} from '#src/Libraries/Layout/TabletDevice';

/**
 * The only place that reads Dimensions (Lightbox and two menu clamps aside). FormFactorProvider and
 * useAvailableWidth build their external stores from these, so nothing else needs the window size.
 */

/** Subscribe to window and screen changes. Snapshot getters below return primitives, so React only re-renders on a real change. */
export const subscribeToWindowSize = (onChange: () => void): (() => void) => {
  const subscription = Dimensions.addEventListener('change', onChange);
  return () => subscription.remove();
};

/** Window width in dp. Changes with every pixel of a resize. */
export const getWindowWidth = (): number => Dimensions.get('window').width;

// The iPad idiom never changes, so read it once. Android is re-evaluated from the screen size on every read.
const isIPad = DeviceInfo.isTablet();

/**
 * Whether the device is a tablet right now (the rule is in TabletDevice.ts). On Android it follows the screen size, so
 * a foldable flips when it unfolds or folds. Read by the form factor store and by code outside React.
 */
export const getIsTabletDevice = (): boolean => {
  const {width, height} = Dimensions.get('screen');
  return isTabletDevice({
    os: Platform.OS === 'android' ? 'android' : 'ios',
    isIPad,
    screenWidth: width,
    screenHeight: height,
  });
};

/**
 * The form factor's store snapshot: width class (from the window width), orientation (from the screen, so the
 * keyboard shrinking the window cannot flip it) and whether the device is a tablet. Height never appears, so a
 * height-only change is not a change.
 */
export const getFormFactorKey = (): number => {
  const {width: screenWidth, height: screenHeight} = Dimensions.get('screen');
  return encodeFormFactorKey(getWidthClass(getWindowWidth()), screenWidth > screenHeight, getIsTabletDevice());
};
