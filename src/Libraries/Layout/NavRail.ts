/**
 * Pure rules for the tablet navigation rail (Layout.md section 7).
 */

/** The collapsed rail's width, before the left safe-area inset (Home Assistant's sidebar). */
export const RAIL_COLLAPSED_WIDTH = 56;

/** The docked, expanded rail's width, before the left safe-area inset. */
export const RAIL_EXPANDED_WIDTH = 256;

/** The gap between the rail's edges and its rows, left and right. */
export const RAIL_ROW_INSET = 4;

/** The height of a rail row (and the gap below it is `RAIL_ROW_INSET`). */
export const RAIL_ROW_HEIGHT = 40;

/** The width of a collapsed row, which is also the slot the icon sits centered in when expanded. */
export const RAIL_ICON_SLOT_WIDTH = RAIL_COLLAPSED_WIDTH - RAIL_ROW_INSET * 2;

/** The width of an expanded row. */
export const RAIL_EXPANDED_ROW_WIDTH = RAIL_EXPANDED_WIDTH - RAIL_ROW_INSET * 2;

export const RAIL_ICON_SIZE = 24;

/** How long the rail takes to dock open or closed. Reduced motion skips it. */
export const RAIL_ANIMATION_MS = 250;

/** The modal drawer's width on the tablet drawer chrome. */
export const TABLET_DRAWER_WIDTH = 260;

interface RailWidthInputs {
  expanded: boolean;
  /** The left safe-area inset, which the rail adds to its own width so its content clears a notch or cutout. */
  leftInset: number;
}

/**
 * The rail's width in dp when settled: its collapsed or expanded width plus the left safe-area inset. This is what the
 * content beside it has to lay out in, so it feeds RailInsetContext (and so `useAvailableWidth`).
 */
export const getRailWidth = ({expanded, leftInset}: RailWidthInputs): number =>
  (expanded ? RAIL_EXPANDED_WIDTH : RAIL_COLLAPSED_WIDTH) + leftInset;

/**
 * A copy of an `rgb(r, g, b)` color at the given opacity, for the active row's tint. Any other color format is returned
 * unchanged.
 */
export const withAlpha = (color: string, alpha: number): string => {
  const match = color.match(/^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/);
  if (!match) {
    return color;
  }
  return `rgba(${match[1]}, ${match[2]}, ${match[3]}, ${alpha})`;
};

export type RailTapAction = 'scrollToTop' | 'popToTop' | 'navigate';

interface RailTapInputs {
  /** The tapped tab is the focused one. */
  isFocused: boolean;
  /** The tapped tab's stack is on its root screen (or was never opened). */
  isAtRoot: boolean;
}

/**
 * What tapping a tab item does (a rail tab, or a Main row in the drawer), with tab semantics (Bluesky: onNavigateTab): focused and at root scrolls to the top,
 * focused but deep pops that tab's stack to its root, otherwise switches to the tab.
 */
export const getRailTapAction = ({isFocused, isAtRoot}: RailTapInputs): RailTapAction => {
  if (!isFocused) {
    return 'navigate';
  }
  return isAtRoot ? 'scrollToTop' : 'popToTop';
};

interface StackStateLike {
  index?: number;
  routes?: unknown[];
}

/** Whether a tab's nested stack state is at its root. A tab whose stack never mounted has no state and is at root. */
export const isStackAtRoot = (state: StackStateLike | undefined): boolean => {
  if (!state?.routes) {
    return true;
  }
  return (state.index ?? state.routes.length - 1) === 0;
};
