import {Dimensions} from 'react-native';

import {encodeFormFactorKey, getWidthClass} from '#src/Libraries/Layout/FormFactor';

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

/**
 * The form factor's store snapshot: width class (from the window width) and orientation (from the screen, so
 * the keyboard shrinking the window cannot flip it). Height never appears, so a height-only change is not a change.
 */
export const getFormFactorKey = (): number => {
  const {width: screenWidth, height: screenHeight} = Dimensions.get('screen');
  return encodeFormFactorKey(getWidthClass(getWindowWidth()), screenWidth > screenHeight);
};
