import {getDefaultHeaderHeight} from '@react-navigation/elements';
import {useSafeAreaFrame, useSafeAreaInsets} from 'react-native-safe-area-context';

/**
 * The height in dp of a stack header on this device: the status bar inset plus React Navigation's default header
 * height, computed with the same function and inputs the stack's own header uses. The tablet rail's header block takes
 * this height so its hairline lines up exactly with the one under each screen header.
 */
export const useStackHeaderHeight = (): number => {
  const frame = useSafeAreaFrame();
  const insets = useSafeAreaInsets();
  return getDefaultHeaderHeight(frame, false, insets.top);
};
