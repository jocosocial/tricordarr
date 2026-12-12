/**
 * Pure rules for the tablet navigation rail (Layout.md section 7).
 */

/** The collapsed rail: always the starting state, and the width content is measured against. */
export const RAIL_WIDTH = 80;

/** The overlay rail the hamburger opens. It never pushes content. */
export const RAIL_EXPANDED_WIDTH = 260;

/** The modal drawer's width on the tablet drawer chrome: the same 'expanded' size as the overlay rail. */
export const TABLET_DRAWER_WIDTH = RAIL_EXPANDED_WIDTH;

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
