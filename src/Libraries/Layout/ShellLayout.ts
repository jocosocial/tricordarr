import type {WidthClass} from '#src/Libraries/Layout/FormFactor';

/**
 * How the five tabs are reached:
 * - `bottomBar`: the bottom tab bar plus the modal drawer (every phone, and a tablet at a compact width).
 * - `drawer`: no bar and no rail. The header hamburger (and an edge swipe) opens the modal drawer, whose first section
 *   (Main) holds the tabs. Tablet experiment (Layout.md section 7).
 * - `rail`: the 80pt navigation rail and its 260pt overlay, with no modal drawer (Layout.md section 7).
 */
export type NavChrome = 'bottomBar' | 'drawer' | 'rail';

/** The chromes a tablet can use. */
export type TabletNavChrome = Exclude<NavChrome, 'bottomBar'>;

/**
 * THE switch for tablet navigation chrome: what a tablet device at a medium or expanded width gets instead of the
 * bottom bar. `'drawer'` is the current experiment. Set it to `'rail'` to restore the Phase 3 navigation rail; nothing
 * else needs to change. Phones and compact widths always use `bottomBar` whatever this says.
 */
export const TABLET_NAV_CHROME: TabletNavChrome = 'drawer';

export interface ShellLayout {
  navChrome: NavChrome;
  /**
   * The default content column for screens that follow the shell: none on phones, the reading column on medium
   * widths, and the wide column once expanded.
   */
  contentColumn: 'none' | 'reading' | 'wide';
  /** Master/detail panes (Phase 4). Nothing consumes this yet. */
  supportsSplitView: boolean;
}

export interface ShellLayoutInputs {
  widthClass: WidthClass;
  isTabletDevice: boolean;
  /** Which chrome a tablet gets. Defaults to TABLET_NAV_CHROME; a parameter so both values can be tested. */
  tabletNavChrome?: TabletNavChrome;
}

/**
 * Shell-level layout decisions from the form factor, so screens consume decisions rather than width thresholds.
 * A rotated phone never gets tablet chrome: it needs a tablet device as well as a non-compact width.
 */
export const getShellLayout = ({
  widthClass,
  isTabletDevice,
  tabletNavChrome = TABLET_NAV_CHROME,
}: ShellLayoutInputs): ShellLayout => ({
  navChrome: isTabletDevice && widthClass !== 'compact' ? tabletNavChrome : 'bottomBar',
  contentColumn: widthClass === 'compact' ? 'none' : widthClass === 'medium' ? 'reading' : 'wide',
  supportsSplitView: isTabletDevice && widthClass === 'expanded',
});

/** Whether the app renders its modal drawer (the hamburger opens it). Only the rail has none. */
export const navChromeHasModalDrawer = (navChrome: NavChrome): boolean => navChrome !== 'rail';

/** Whether the bottom tab bar is drawn, and so the tab navigator's footer is non-zero. */
export const navChromeHasBottomBar = (navChrome: NavChrome): boolean => navChrome === 'bottomBar';

/**
 * Whether the drawer lists the five tabs in its Main section, because no bottom bar shows them. Compact keeps the tabs
 * in the bar, so its drawer has no Main section.
 */
export const navChromeShowsTabsInDrawer = (navChrome: NavChrome): boolean => navChrome !== 'bottomBar';

/**
 * Whether dragging in from the left screen edge opens the modal drawer. Only the drawer chrome: phones keep the
 * hamburger-only behavior they have always had, and the rail has no modal drawer.
 */
export const navChromeAllowsDrawerSwipe = (navChrome: NavChrome): boolean => navChrome === 'drawer';

/**
 * `getShellLayout` plus the transient shell state a screen can read. `railExpanded` is the user's hamburger toggle
 * (ShellProvider state), not a width decision, so it is not part of the pure function.
 */
export interface ShellLayoutState extends ShellLayout {
  railExpanded: boolean;
}
