import {useContext, useSyncExternalStore} from 'react';

import {FormFactorWidthContext} from '#src/Context/Contexts/FormFactorContext';
import {useRailInset} from '#src/Context/Contexts/RailInsetContext';
import {getWindowWidth, subscribeToWindowSize} from '#src/Libraries/Layout/WindowSize';

/**
 * The width in dp the caller has to lay out in: the containing sheet or menu's measured width, else the window's
 * less the navigation rail beside the screens (collapsed or docked open, whichever it is now: the docked rail reflows
 * the content).
 * For the few components that need pixels (a grid's column count, a column's border). It re-renders on every
 * width change, so use `useFormFactor()` when the width class is enough. A height-only change does not re-render it.
 */
export const useAvailableWidth = (): number => {
  const containerWidth = useContext(FormFactorWidthContext);
  const railInset = useRailInset();
  const windowWidth = useSyncExternalStore(subscribeToWindowSize, getWindowWidth);
  return containerWidth ?? windowWidth - railInset;
};
