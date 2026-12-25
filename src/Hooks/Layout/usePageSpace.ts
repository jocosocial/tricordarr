import {useCallback, useState} from 'react';
import type {LayoutChangeEvent} from 'react-native';

import {useFormFactor} from '#src/Context/Contexts/FormFactorContext';
import {getPageSpace} from '#src/Libraries/Layout/LayoutPresets';

/**
 * How much a page can put side by side. Give `onLayout` to the view that holds the page. It is measured rather than taken
 * from the window, so it is right in a pane as well as on a whole screen.
 */
export const usePageSpace = () => {
  const {isTabletLayout} = useFormFactor();
  const [containerWidth, setContainerWidth] = useState(0);
  const onLayout = useCallback((event: LayoutChangeEvent) => {
    setContainerWidth(event.nativeEvent.layout.width);
  }, []);

  return {pageSpace: getPageSpace({isTabletLayout, containerWidth}), onLayout};
};
