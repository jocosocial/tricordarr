/**
 * Pure form factor helpers. Kept free of React and native imports so they are unit testable.
 * See docs/Specifications/Layout.md.
 */

export type WidthClass = 'compact' | 'medium' | 'expanded';

/** Window width (dp) at which `medium` begins. Material window size classes. */
export const MEDIUM_MIN_WIDTH = 600;
/** Window width (dp) at which `expanded` begins. Material window size classes. */
export const EXPANDED_MIN_WIDTH = 840;

export interface WidthClassOptions<T> {
  compact?: T;
  medium?: T;
  expanded?: T;
  default?: T;
}

/**
 * Classify a window width into a Material width class.
 * compact < 600, medium 600-839, expanded >= 840.
 */
export const getWidthClass = (width: number): WidthClass => {
  if (width >= EXPANDED_MIN_WIDTH) {
    return 'expanded';
  }
  if (width >= MEDIUM_MIN_WIDTH) {
    return 'medium';
  }
  return 'compact';
};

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
