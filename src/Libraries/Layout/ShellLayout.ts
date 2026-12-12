import type {WidthClass} from '#src/Libraries/Layout/FormFactor';

/** `rail` is the tablet navigation rail (Layout.md §7). Whether it is expanded is a user toggle, not a width decision. */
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
 * A rotated phone never gets a rail: rail chrome needs a tablet device as well as a non-compact width.
 */
export const getShellLayout = ({widthClass, isTabletDevice}: ShellLayoutInputs): ShellLayout => ({
  navChrome: isTabletDevice && widthClass !== 'compact' ? 'rail' : 'bottomBar',
  contentColumn: widthClass === 'compact' ? 'none' : widthClass === 'medium' ? 'reading' : 'wide',
  supportsSplitView: isTabletDevice && widthClass === 'expanded',
});

/**
 * `getShellLayout` plus the transient shell state a screen can read. `railExpanded` is the user's hamburger toggle
 * (ShellProvider state), not a width decision, so it is not part of the pure function.
 */
export interface ShellLayoutState extends ShellLayout {
  railExpanded: boolean;
}
