import {type NavChrome, navChromeAllowsDrawerSwipe, navChromeHasModalDrawer} from '#src/Libraries/Layout/ShellLayout';

interface WalkableNavState {
  type?: string;
  index?: number;
  routes?: {state?: WalkableNavState}[];
}

/**
 * Whether the focused screen is at the root of every stack on its path, i.e. there is no screen to go Back to inside a
 * stack. A screen above a stack's first route owns the left-edge swipe (the stack's back gesture), so the drawer's
 * edge swipe must stand down there. A stack whose state has not been created yet has not left its first route.
 */
export const isNavStateAtStackRoot = (state: WalkableNavState | undefined): boolean => {
  let current = state;
  while (current) {
    const index = current.index ?? 0;
    if (current.type === 'stack' && index > 0) {
      return false;
    }
    current = current.routes?.[index]?.state;
  }
  return true;
};

interface DrawerOpenInputs {
  drawerOpen: boolean;
  navChrome: NavChrome;
}

/**
 * Whether the modal drawer is actually open: it was asked to open and this chrome has a modal drawer at all. The rail
 * has none (its overlay is a separate surface), so a drawer opened before a chrome flip is closed by the flip.
 */
export const isModalDrawerOpen = ({drawerOpen, navChrome}: DrawerOpenInputs): boolean =>
  drawerOpen && navChromeHasModalDrawer(navChrome);

interface DrawerSwipeInputs {
  navChrome: NavChrome;
  /** See isNavStateAtStackRoot. */
  atStackRoot: boolean;
}

/**
 * Whether dragging in from the left edge opens the modal drawer (and a drag on the open one closes it): only on the
 * drawer chrome, and not while a deeper screen's back gesture owns the edge. Never on the rail, and not on the bottom
 * bar chrome, where the hamburger alone opens it as it always has.
 */
export const isDrawerSwipeEnabled = ({navChrome, atStackRoot}: DrawerSwipeInputs): boolean =>
  navChromeAllowsDrawerSwipe(navChrome) && atStackRoot;
