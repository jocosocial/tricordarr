import type {WidthClass} from '#src/Libraries/Layout/FormFactor';

/**
 * How the five tabs are reached:
 * - `bottomBar`: the bottom tab bar plus the modal drawer (every phone, and a tablet at a compact width).
 * - `rail`: the docked navigation rail (56pt collapsed, 256pt expanded, reflowing the content) holding every drawer
 *   destination, with no modal drawer (Layout.md section 7.1). A tablet device at a medium or expanded width.
 */
export type NavChrome = 'bottomBar' | 'rail';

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
}

/**
 * Shell-level layout decisions from the form factor, so screens consume decisions rather than width thresholds.
 * A rotated phone never gets tablet chrome: it needs a tablet device as well as a non-compact width.
 */
export const getShellLayout = ({widthClass, isTabletDevice}: ShellLayoutInputs): ShellLayout => ({
  navChrome: isTabletDevice && widthClass !== 'compact' ? 'rail' : 'bottomBar',
  contentColumn: widthClass === 'compact' ? 'none' : widthClass === 'medium' ? 'reading' : 'wide',
  supportsSplitView: isTabletDevice && widthClass === 'expanded',
});

/** Whether the app renders its modal drawer (the hamburger opens it). Only the rail has none. */
export const navChromeHasModalDrawer = (navChrome: NavChrome): boolean => navChrome !== 'rail';

/** Whether the bottom tab bar is drawn, and so the tab navigator's footer is non-zero. */
export const navChromeHasBottomBar = (navChrome: NavChrome): boolean => navChrome === 'bottomBar';

/**
 * Whether the drawer's sections list the five tabs as a Main section, because no bottom bar shows them. Only the rail
 * reads it; the phone's drawer has no Main section.
 */
export const navChromeShowsTabsInDrawer = (navChrome: NavChrome): boolean => navChrome !== 'bottomBar';

/**
 * Whether drawer destinations open in the hidden More tab (a top-level place with its own highlight) instead of being
 * pushed onto Today's stack. Only the rail; phones keep the push (Layout.md section 7.2).
 */
export const navChromeUsesMoreTab = (navChrome: NavChrome): boolean => navChrome !== 'bottomBar';

/**
 * Whether the rail's footer (Notifications, Account) replaces the Today header's two menus. Only the rail chrome has a
 * footer; phones keep the menus in the header.
 */
export const navChromeHasRailFooter = (navChrome: NavChrome): boolean => navChrome === 'rail';

/**
 * `getShellLayout` plus the shell state a screen can read. `railExpanded` is the user's hamburger toggle (persisted per
 * device in the app config), not a width decision, so it is not part of the pure function.
 */
export interface ShellLayoutState extends ShellLayout {
  railExpanded: boolean;
}
