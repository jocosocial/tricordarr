/** Smallest screen side (dp) of an Android tablet. Material's sw600dp, the same line the width classes use. */
export const ANDROID_TABLET_MIN_SMALLEST_SIDE = 600;

export interface TabletDeviceInputs {
  os: 'ios' | 'android';
  /**
   * The iPad idiom (isIPad in Detection.ts), which the iPad app also reports on a Mac. DeviceInfo.isTablet() is false
   * there, so don't use it. Only read on iOS, where it is fixed for the life of the device.
   */
  isIPad: boolean;
  /** Screen (not window) size in dp, so Split View and the keyboard do not move it. Only read on Android. */
  screenWidth: number;
  screenHeight: number;
}

/**
 * Whether the device is a tablet right now. This is the single rule behind every tablet layout: a phone is never
 * a tablet at any width or orientation, and a foldable counts as one while its screen is tablet sized.
 * iOS: the iPad idiom. Android: the smallest screen side is at least 600dp, so it is re-evaluated as a foldable
 * unfolds and folds, and a phone (smallest side under 600dp even in landscape) never qualifies.
 */
export const isTabletDevice = ({os, isIPad, screenWidth, screenHeight}: TabletDeviceInputs): boolean =>
  os === 'ios' ? isIPad : Math.min(screenWidth, screenHeight) >= ANDROID_TABLET_MIN_SMALLEST_SIDE;
