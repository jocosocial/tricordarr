import React, {type ComponentRef, type PropsWithChildren, useLayoutEffect, useRef} from 'react';
import {type LayoutChangeEvent, StyleSheet, View} from 'react-native';

/**
 * More than a row is ever taller than its container. A scrolling view is also capped at the height there is, and clips
 * what is past it, so margins this far outside the container keep the row at its own height.
 */
const HEIGHT_ALLOWANCE = 100;

const styles = StyleSheet.create({
  // A scrolling parent lets Yoga lay a row out wider than the space there is. Under any other parent the row is capped at
  // that space, and would report the width of its container instead of its content.
  unbounded: {flexDirection: 'row', overflow: 'scroll', marginVertical: -HEIGHT_ALLOWANCE},
  row: {flexDirection: 'row', alignItems: 'center'},
});

interface MeasuredWidthViewProps extends PropsWithChildren {
  /** Told the content's width whenever it changes, and zero when this is removed. */
  onWidth: (width: number) => void;
}

/**
 * A row as wide as its content, which reports that width. It measures before the first paint, so what depends on the
 * width doesn't visibly jump.
 */
export const MeasuredWidthView = ({onWidth, children}: MeasuredWidthViewProps) => {
  const ref = useRef<ComponentRef<typeof View>>(null);

  useLayoutEffect(() => {
    ref.current?.measure((_x, _y, width) => onWidth(width));
  });

  useLayoutEffect(() => () => onWidth(0), [onWidth]);

  // Content that resizes itself, such as with a new text size, doesn't render this again.
  const onLayout = (event: LayoutChangeEvent) => onWidth(event.nativeEvent.layout.width);

  return (
    <View style={styles.unbounded}>
      <View ref={ref} onLayout={onLayout} style={styles.row} collapsable={false}>
        {children}
      </View>
    </View>
  );
};
