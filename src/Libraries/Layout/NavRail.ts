/**
 * Pure rules for the tablet navigation rail.
 */

/** The collapsed rail's width, before the left safe-area inset (Home Assistant's sidebar). */
export const RAIL_COLLAPSED_WIDTH = 56;

/** The open rail's width, before the left safe-area inset. */
export const RAIL_EXPANDED_WIDTH = 256;

/** The gap between the rail's edges and its rows, left and right. */
export const RAIL_ROW_INSET = 4;

/** The height of a rail row (and the gap below it is `RAIL_ROW_INSET`). */
export const RAIL_ROW_HEIGHT = 40;

/**
 * The height of the band between two rail sections (a hairline, labelled when expanded). It is the same in every rail
 * state so no icon moves when the rail opens or closes.
 */
export const RAIL_SECTION_BAND_HEIGHT = 24;

/** The width of a collapsed row, which is also the slot the icon sits centered in when expanded. */
export const RAIL_ICON_SLOT_WIDTH = RAIL_COLLAPSED_WIDTH - RAIL_ROW_INSET * 2;

/** The width of an expanded row. */
export const RAIL_EXPANDED_ROW_WIDTH = RAIL_EXPANDED_WIDTH - RAIL_ROW_INSET * 2;

export const RAIL_ICON_SIZE = 24;

/** How long the rail takes to open or close all the way. Reduced motion skips it. */
export const RAIL_ANIMATION_MS = 180;

/** How dark the screens behind the open rail get. Lighter than a sheet's backdrop, so they stay readable. */
export const RAIL_SCRIM_OPACITY = 0.32;

/** The shortest snap after a drag, so a release close to the end still reads as a settle rather than a jump. */
export const RAIL_SNAP_MIN_MS = 60;

/** How far (dp) a drag on the rail must travel sideways before it takes over from taps and the list's scrolling. */
export const RAIL_SWIPE_ACTIVE_OFFSET_X = 10;

/** How far (dp) a drag may travel vertically before it is left to the rail list's scrolling. */
export const RAIL_SWIPE_FAIL_OFFSET_Y = 10;

/** A release faster than this (dp per second) snaps the rail the way it was thrown, wherever it is. */
export const RAIL_FLING_VELOCITY = 500;

interface RailWidthInputs {
  expanded: boolean;
  /** The left safe-area inset, which the rail adds to its own width so its content clears a notch or cutout. */
  leftInset: number;
}

/**
 * The rail's width in dp when settled: its collapsed or expanded width plus the left safe-area inset. The
 * content beside it is always laid out for the collapsed width (see `useRailWidth`).
 */
export const getRailWidth = ({expanded, leftInset}: RailWidthInputs): number => {
  'worklet';
  return (expanded ? RAIL_EXPANDED_WIDTH : RAIL_COLLAPSED_WIDTH) + leftInset;
};

/**
 * The rail's width while a finger drags it: the width it had when the drag began plus how far the finger has moved,
 * held between the collapsed and the expanded widths (each plus the left safe-area inset). A worklet, since the drag
 * runs on the UI thread.
 */
export const clampRailDragWidth = (startWidth: number, translationX: number, leftInset: number): number => {
  'worklet';
  const min = RAIL_COLLAPSED_WIDTH + leftInset;
  const max = RAIL_EXPANDED_WIDTH + leftInset;
  return Math.min(max, Math.max(min, startWidth + translationX));
};

/** How far open the rail is at a width, from 0 (collapsed) to 1 (open). A worklet, since the drag runs on the UI thread. */
export const getRailOpenProgress = (width: number, leftInset: number): number => {
  'worklet';
  return (width - leftInset - RAIL_COLLAPSED_WIDTH) / (RAIL_EXPANDED_WIDTH - RAIL_COLLAPSED_WIDTH);
};

interface RailSnapInputs {
  /** The rail's width when the finger lifted. */
  width: number;
  /** The horizontal velocity at release, dp per second, positive towards the right. */
  velocityX: number;
  leftInset: number;
}

/**
 * Whether a released drag leaves the rail expanded. A fling faster than RAIL_FLING_VELOCITY goes the way it was thrown;
 * a slower release goes to whichever end the rail is past the midpoint towards. A worklet, since the drag runs on the UI
 * thread.
 */
export const getRailSnapExpanded = ({width, velocityX, leftInset}: RailSnapInputs): boolean => {
  'worklet';
  if (Math.abs(velocityX) > RAIL_FLING_VELOCITY) {
    return velocityX > 0;
  }
  const midpoint = (RAIL_COLLAPSED_WIDTH + RAIL_EXPANDED_WIDTH) / 2 + leftInset;
  return width > midpoint;
};

interface RailSnapDurationInputs {
  /** The rail's width when the finger lifted. */
  fromWidth: number;
  /** The width it snaps to. */
  toWidth: number;
  /** The horizontal velocity at release, dp per second, positive towards the right. */
  velocityX: number;
}

/**
 * How long the snap after a drag takes, in ms. It scales with the distance left to travel (a full open or close takes
 * RAIL_ANIMATION_MS), and a release already moving towards the target finishes at least as fast as the finger was
 * going, so a flick never slows down on release. Held to at least RAIL_SNAP_MIN_MS, and 0 when there is nothing to
 * travel. A worklet, since the drag runs on the UI thread.
 */
export const getRailSnapDuration = ({fromWidth, toWidth, velocityX}: RailSnapDurationInputs): number => {
  'worklet';
  const distance = Math.abs(toWidth - fromWidth);
  if (distance === 0) {
    return 0;
  }
  let duration = (RAIL_ANIMATION_MS * distance) / (RAIL_EXPANDED_WIDTH - RAIL_COLLAPSED_WIDTH);
  const towardsTarget = (toWidth - fromWidth) * velocityX > 0;
  if (towardsTarget) {
    duration = Math.min(duration, (distance / Math.abs(velocityX)) * 1000);
  }
  return Math.min(RAIL_ANIMATION_MS, Math.max(RAIL_SNAP_MIN_MS, duration));
};

/**
 * The tallest vertical run (dp) of one screen edge an app may exclude from Android's system Back gesture. The system
 * honors at most 200dp of exclusion height per edge and ignores the rest, so the band stays within it.
 */
export const GESTURE_EXCLUSION_MAX_HEIGHT = 200;

export interface RailGestureExclusionInputs {
  /** The rail list's top edge in window coordinates, dp. */
  listTop: number;
  /** The rail list's height, dp. */
  listHeight: number;
  /** The settled rail width including the left safe-area inset, dp. The rail starts at the window's left edge. */
  railWidth: number;
  /** Physical pixels per dp (PixelRatio.get()). */
  density: number;
}

/** A rectangle in physical pixels of the root decor view, the space `setSystemGestureExclusionRects` takes. */
export interface PixelRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/**
 * The part of the rail reserved from Android's system Back gesture, in physical pixels: the vertical middle of the
 * rail's scrolling list, at most GESTURE_EXCLUSION_MAX_HEIGHT dp tall, and the rail's full width. The middle is
 * where a thumb rests when a tablet is held in landscape or portrait, so a swipe from the edge there opens or closes
 * the rail, while the top (header, status bar) and bottom (footer, navigation bar) stay with the system. One 200dp
 * band is the most the system honors per edge. Returns undefined when the list has no size yet.
 */
export const getRailGestureExclusionRect = ({
  listTop,
  listHeight,
  railWidth,
  density,
}: RailGestureExclusionInputs): PixelRect | undefined => {
  if (listHeight <= 0 || railWidth <= 0 || density <= 0) {
    return undefined;
  }
  const bandHeight = Math.min(GESTURE_EXCLUSION_MAX_HEIGHT, listHeight);
  const top = listTop + (listHeight - bandHeight) / 2;
  return {
    left: 0,
    top: Math.round(top * density),
    right: Math.round(railWidth * density),
    bottom: Math.round((top + bandHeight) * density),
  };
};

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

/** Whether a tab's stack state is at its root. A tab whose stack never mounted has no state and is at root. */
export const isStackAtRoot = (state: StackStateLike | undefined): boolean => {
  if (!state?.routes) {
    return true;
  }
  return (state.index ?? state.routes.length - 1) === 0;
};
