import {BottomSheetView} from '@gorhom/bottom-sheet';
import React, {type PropsWithChildren, useCallback, useState} from 'react';
import type {LayoutChangeEvent} from 'react-native';

import {useBottomSheetSnackbarOffset} from '#src/Context/Contexts/BottomSheetSnackbarOffsetContext';
import {FormFactorWidthProvider} from '#src/Context/Providers/FormFactorWidthProvider';

/** Gorhom default handle: 10px padding + 4px indicator. Not included in BottomSheetView layout. */
const HANDLE_HEIGHT = 24;

/**
 * BottomSheetView that reports its on-screen height (plus handle) so the sheet's
 * snackbar can sit above it, matching ImageViewerSnackbar's footer offset.
 *
 * It also provides its measured width (FormFactorWidthProvider), so content in a sheet classifies and styles against
 * the sheet rather than the window (and does not center a content column inside it). The sheet is only measurable
 * here, not in BottomSheetProvider, which sits above every sheet.
 */
export const MeasuredBottomSheetView = ({children}: PropsWithChildren) => {
  const setSheetHeight = useBottomSheetSnackbarOffset();
  const [sheetWidth, setSheetWidth] = useState<number | undefined>(undefined);

  const handleLayout = useCallback(
    (event: LayoutChangeEvent) => {
      const {width, height} = event.nativeEvent.layout;
      setSheetHeight(height + HANDLE_HEIGHT);
      setSheetWidth(width);
    },
    [setSheetHeight],
  );

  return (
    <FormFactorWidthProvider width={sheetWidth}>
      <BottomSheetView onLayout={handleLayout}>{children}</BottomSheetView>
    </FormFactorWidthProvider>
  );
};
