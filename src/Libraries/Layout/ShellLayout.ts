import type {WidthClass} from '#src/Libraries/Layout/FormFactor';

/**
 * How the five tabs are reached:
 * - `bottomBar`: the bottom tab bar plus the modal drawer (every phone, and a tablet at a compact width).
 * - `rail`: the navigation rail beside the content, holding every drawer destination. It widens over the content to show
 *   their names, so there is no modal drawer. A tablet device at a medium or expanded width.
 */
export type NavChrome = 'bottomBar' | 'rail';

export interface ShellLayout {
  navChrome: NavChrome;
  /**
   * The default content column for screens that follow the shell: none on phones, the reading column on medium
   * widths, and the wide column once expanded.
   */
  contentColumn: 'none' | 'reading' | 'wide';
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
});

/** The space in dp beside the rail that a tab needs before it draws its history as two panes. */
export const SPLIT_VIEW_MIN_WIDTH = 840;
/**
 * The narrowest and widest the list pane of a split view gets, and its share of the space between them. The range is the
 * width of a phone, because the pane shows the same rows a phone does.
 */
export const LIST_PANE_MIN_WIDTH = 375;
export const LIST_PANE_MAX_WIDTH = 430;
export const LIST_PANE_SHARE = 0.35;

/**
 * Whether a tab draws as a list pane beside a detail pane. It measures the space the tab has, which is the window less
 * the rail beside it (`useAvailableWidth`), not the window. Only a tablet splits: a phone never does, whatever its width.
 */
export const shouldSplitView = ({availableWidth, isTabletDevice}: {availableWidth: number; isTabletDevice: boolean}) =>
  isTabletDevice && availableWidth >= SPLIT_VIEW_MIN_WIDTH;

/**
 * The list pane's width: about a third of the space beside the rail, kept to the width of a phone.
 */
export const getListPaneWidth = (availableWidth: number): number =>
  Math.min(LIST_PANE_MAX_WIDTH, Math.max(LIST_PANE_MIN_WIDTH, Math.round(availableWidth * LIST_PANE_SHARE)));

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
 * Whether the rail's footer (Notifications, Account) replaces the Today header's two menus. Only the rail chrome has a
 * footer; phones keep the menus in the header.
 */
export const navChromeHasRailFooter = (navChrome: NavChrome): boolean => navChrome === 'rail';
