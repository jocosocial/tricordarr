import React, {type PropsWithChildren, useCallback, useState} from 'react';
import {type LayoutChangeEvent, StyleSheet, View} from 'react-native';

import {FormFactorWidthProvider} from '#src/Context/Providers/FormFactorWidthProvider';

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
});

/**
 * Fills a bottom sheet and provides its measured width (FormFactorWidthProvider), so content in the sheet classifies
 * and styles against the sheet rather than the window. For sheets whose content scrolls (a BottomSheetFlatList or
 * BottomSheetScrollView); MeasuredBottomSheetView does the same for dynamically sized sheets. The content must read
 * `useStyles()` in a component below this one, not in the sheet that renders it.
 */
export const MeasuredBottomSheetContent = ({children}: PropsWithChildren) => {
  const [width, setWidth] = useState<number | undefined>(undefined);
  const onLayout = useCallback((event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width), []);
  return (
    <FormFactorWidthProvider width={width}>
      <View style={styles.fill} onLayout={onLayout}>
        {children}
      </View>
    </FormFactorWidthProvider>
  );
};
