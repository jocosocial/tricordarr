import {type NavChrome, navChromeHasBottomBar} from '#src/Libraries/Layout/ShellLayout';

export interface ScreenBottomInset {
  /** Opaque padding under the screen's content, painted in the screen background (compact, outside the tab bar). */
  padding: number;
  /** Bottom safe-area inset the screen's content must clear itself, because the content runs under it. */
  content: number;
}

interface ScreenBottomInsetInputs {
  navChrome: NavChrome;
  /** The screen sits above a bottom tab bar, which already covers the inset. */
  hasTabBar: boolean;
  /** The bottom safe-area inset (home indicator, system navigation bar). */
  safeAreaBottom: number;
}

/**
 * How `AppView` treats the bottom safe-area inset. A tab bar covers it, and phones outside the tab bar keep the
 * painted padding strip they always had. Without a bottom bar on a tablet the screen runs to the window edge and the
 * inset is the content's to clear instead: scroll containers pad their content, and a composer, FAB or snackbar
 * sits above it.
 */
export const getScreenBottomInset = ({
  navChrome,
  hasTabBar,
  safeAreaBottom,
}: ScreenBottomInsetInputs): ScreenBottomInset => {
  if (hasTabBar) {
    return {padding: 0, content: 0};
  }
  return navChromeHasBottomBar(navChrome)
    ? {padding: safeAreaBottom, content: 0}
    : {padding: 0, content: safeAreaBottom};
};
