import {createContext, useContext, useMemo} from 'react';

/**
 * The bottom safe-area inset the current screen's content must clear itself (see getScreenBottomInset). `AppView`
 * provides it: non-zero only on a tablet without a bottom bar, where the screen runs under the home indicator.
 * 0 everywhere else, including inside bottom sheets and other surfaces outside an `AppView`.
 */
export const ScreenBottomInsetContext = createContext<number>(0);

/** The bottom safe-area inset the current screen's content must clear itself, or 0. */
export const useScreenBottomInset = () => useContext(ScreenBottomInsetContext);

/**
 * `{paddingBottom}` for a scroll container's `contentContainerStyle`, so its last row rests clear of the inset and
 * scrolls under it. A stable object for a given inset. Merge it into an existing style with `StyleSheet.flatten`.
 */
export const useScreenBottomInsetStyle = () => {
  const inset = useScreenBottomInset();
  return useMemo(() => ({paddingBottom: inset}), [inset]);
};
