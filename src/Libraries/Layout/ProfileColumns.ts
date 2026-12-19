/** Width of the profile's avatar and byline column when it sits beside the cards. */
export const PROFILE_SIDE_COLUMN_WIDTH = 300;

/**
 * The narrowest container that fits the side column beside a usable cards column. Below it the profile stacks even on a
 * tablet layout, such as a medium window with the rail expanded.
 */
export const PROFILE_TWO_COLUMN_MIN_WIDTH = 760;

export interface ProfileColumnsInputs {
  isTabletLayout: boolean;
  /** The profile's measured container width, 0 before it lays out. */
  containerWidth: number;
}

/**
 * Whether the profile puts its avatar and byline in a side column beside the cards: on a tablet layout, and only when
 * the container the screen gives it is wide enough. Measured rather than taken from the window, so it follows the
 * column and the rail.
 */
export const shouldSplitProfileColumns = ({isTabletLayout, containerWidth}: ProfileColumnsInputs): boolean =>
  isTabletLayout && containerWidth >= PROFILE_TWO_COLUMN_MIN_WIDTH;
