import React, {type PropsWithChildren, useMemo, useRef} from 'react';
import {type LayoutChangeEvent, type StyleProp, View, type ViewInstance, type ViewStyle} from 'react-native';

import {ImageViewportContext, useImageViewports} from '#src/Context/Contexts/ImageViewportContext';

interface ImageViewportProps extends PropsWithChildren {
  style?: StyleProp<ViewStyle>;
  onLayout?: (event: LayoutChangeEvent) => void;
}

/**
 * A view that clips scrolling content. An animation playing inside it stops once it is scrolled out
 * of this view, even if it is still on the screen.
 */
export const ImageViewport = ({children, style, onLayout}: ImageViewportProps) => {
  const outerViewports = useImageViewports();
  const ref = useRef<ViewInstance>(null);
  const viewports = useMemo(() => [...outerViewports, ref], [outerViewports]);

  return (
    <View ref={ref} collapsable={false} style={style} onLayout={onLayout}>
      <ImageViewportContext.Provider value={viewports}>{children}</ImageViewportContext.Provider>
    </View>
  );
};
