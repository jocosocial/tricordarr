/**
 * Pure form factor helpers. Kept free of React and native imports so they are unit testable.
 * See docs/architecture/interface/layout.md.
 */

export type WidthClass = 'compact' | 'medium' | 'expanded';

/** Container width (dp) at which `medium` begins. Material window size classes. Used for sheets and menus. */
export const MEDIUM_MIN_WIDTH = 600;
/**
 * Window width (dp) at which the window's `medium` begins. Higher than a container's, so a 7 inch tablet in portrait
 * and a half-screen iPad get the phone layout rather than a rail squeezed beside a narrow column.
 */
export const WINDOW_MEDIUM_MIN_WIDTH = 720;
/** Window width (dp) at which `expanded` begins. Material window size classes. */
export const EXPANDED_MIN_WIDTH = 840;

export interface WidthClassOptions<T> {
  compact?: T;
  medium?: T;
  expanded?: T;
  default?: T;
}

/** Classify a width given where `medium` begins. Expanded is 840 for both windows and containers. */
const classifyWidth = (width: number, mediumMinWidth: number): WidthClass => {
  if (width >= EXPANDED_MIN_WIDTH) {
    return 'expanded';
  }
  if (width >= mediumMinWidth) {
    return 'medium';
  }
  return 'compact';
};

/**
 * Classify the width of a container (a sheet, menu or dialog) inside the window.
 * compact < 600, medium 600-839, expanded >= 840. The window uses `getWindowWidthClass` instead.
 */
export const getWidthClass = (width: number): WidthClass => classifyWidth(width, MEDIUM_MIN_WIDTH);

/**
 * Classify the width of the app's window.
 * compact < 720, medium 720-839, expanded >= 840. This is what decides the bottom bar or the rail.
 */
export const getWindowWidthClass = (width: number): WidthClass => classifyWidth(width, WINDOW_MEDIUM_MIN_WIDTH);

/**
 * Pick a value for a width class. Resolution is mobile-first: a class with no value of its own
 * inherits from the next narrower class (expanded -> medium -> compact), then falls back to
 * `default`. Returns undefined if nothing matches.
 */
export const selectByWidthClass = <T>(widthClass: WidthClass, options: WidthClassOptions<T>): T | undefined => {
  const candidates: (T | undefined)[] =
    widthClass === 'expanded'
      ? [options.expanded, options.medium, options.compact]
      : widthClass === 'medium'
        ? [options.medium, options.compact]
        : [options.compact];
  const match = candidates.find(candidate => candidate !== undefined);
  return match !== undefined ? match : options.default;
};

export interface FormFactor {
  widthClass: WidthClass;
  isCompact: boolean;
  isMedium: boolean;
  isExpanded: boolean;
  /** compact */
  isPhoneLayout: boolean;
  /** medium | expanded */
  isTabletLayout: boolean;
  /**
   * The device is held in landscape. Derived from the screen, not the window, so in Split View it can be true
   * while the window is narrow and portrait-shaped. A quirk flag only: do not lay out with it.
   */
  isLandscape: boolean;
  /**
   * The device is a tablet right now (see TabletDevice.ts): an iPad, or an Android screen at least 600dp on its smallest
   * side, which includes an unfolded foldable. Layout decisions use widthClass, which is always compact when this is false.
   */
  isTabletDevice: boolean;
  select: <T>(options: WidthClassOptions<T>) => T | undefined;
}

export interface FormFactorInputs {
  widthClass: WidthClass;
  isLandscape: boolean;
  isTabletDevice: boolean;
}

/**
 * The width class a device may use. A device that is not a tablet is always `compact`, at any window width and
 * orientation, so a phone keeps the phone layout when rotated. This is the one place that rule is applied.
 */
export const clampWidthClass = (widthClass: WidthClass, isTabletDevice: boolean): WidthClass =>
  isTabletDevice ? widthClass : 'compact';

/**
 * Build the form factor. It holds only what flips: the width class, orientation and device. Pixel widths
 * change on every resize and are not part of it (see useAvailableWidth), so consumers of this do not
 * re-render as a window is dragged. The width class is clamped to compact on a non-tablet.
 */
export const createFormFactor = ({
  widthClass: rawWidthClass,
  isLandscape,
  isTabletDevice,
}: FormFactorInputs): FormFactor => {
  const widthClass = clampWidthClass(rawWidthClass, isTabletDevice);
  return {
    widthClass,
    isCompact: widthClass === 'compact',
    isMedium: widthClass === 'medium',
    isExpanded: widthClass === 'expanded',
    isPhoneLayout: widthClass === 'compact',
    isTabletLayout: widthClass !== 'compact',
    isLandscape,
    isTabletDevice,
    select: options => selectByWidthClass(widthClass, options),
  };
};

/**
 * The form factor of a contained surface (a bottom sheet, menu or dialog) of the given width inside a window.
 * The width class follows the surface, so content classifies against the sheet it is in rather than the window.
 * Orientation and the device stay the window's, so a container on a non-tablet never classifies above compact.
 */
export const withContainerWidth = (windowFormFactor: FormFactor, containerWidth: number): FormFactor =>
  createFormFactor({
    widthClass: getWidthClass(containerWidth),
    isLandscape: windowFormFactor.isLandscape,
    isTabletDevice: windowFormFactor.isTabletDevice,
  });

const WIDTH_CLASSES: readonly WidthClass[] = ['compact', 'medium', 'expanded'];

/**
 * Pack the width class, orientation and tablet flag into one small integer. It is the snapshot of the form factor's
 * external store, so React re-renders only when one of them changes, not on every width or height change. The tablet
 * flag is in it so a foldable folding or unfolding re-renders. The width class is clamped to compact on a non-tablet,
 * so a phone resizing across 600dp is not a change.
 */
export const encodeFormFactorKey = (widthClass: WidthClass, isLandscape: boolean, isTabletDevice: boolean): number =>
  (isTabletDevice ? WIDTH_CLASSES.length * 2 : 0) +
  WIDTH_CLASSES.indexOf(clampWidthClass(widthClass, isTabletDevice)) * 2 +
  (isLandscape ? 1 : 0);

/** Unpack a key from `encodeFormFactorKey` back into the width class, orientation and tablet flag. */
export const decodeFormFactorKey = (key: number): FormFactorInputs => {
  const tabletOffset = WIDTH_CLASSES.length * 2;
  const isTabletDevice = key >= tabletOffset;
  const rest = key % tabletOffset;
  return {widthClass: WIDTH_CLASSES[Math.floor(rest / 2)], isLandscape: rest % 2 === 1, isTabletDevice};
};
