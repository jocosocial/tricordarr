import {useWindowDimensions} from 'react-native';

/**
 * The OS text size multiplier (iOS Dynamic Type, Android font scale). Only TextScaleProvider calls this; everything
 * else reads `useTextScale()`, which already accounts for the app's own text size setting.
 */
export const useDeviceFontScale = (): number => useWindowDimensions().fontScale;
