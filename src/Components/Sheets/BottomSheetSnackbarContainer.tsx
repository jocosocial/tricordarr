import {BottomSheetView} from '@gorhom/bottom-sheet';
import React, {createContext, type PropsWithChildren, useCallback, useContext, useState} from 'react';
import type {LayoutChangeEvent} from 'react-native';

import {AppSnackbar} from '#src/Components/Snackbars/AppSnackbar';
import {FormFactorWidthContext} from '#src/Context/Contexts/FormFactorContext';
import {styleDefaults} from '#src/Context/Providers/StyleProvider';

/** Gorhom default handle: 10px padding + 4px indicator. Not included in BottomSheetView layout. */
const HANDLE_HEIGHT = 24;

const BottomSheetSnackbarOffsetContext = createContext<(height: number) => void>(() => {});

/**
 * BottomSheetView that reports its on-screen height (plus handle) so the sheet's
 * snackbar can sit above it, matching ImageViewerSnackbar's footer offset.
 *
 * It also provides its measured width as FormFactorWidthContext, so content in a sheet classifies against the
 * sheet rather than the window (and does not center a content column inside it). The sheet is only measurable
 * here, not in BottomSheetProvider, which sits above every sheet.
 */
export const MeasuredBottomSheetView = ({children}: PropsWithChildren) => {
  const setSheetHeight = useContext(BottomSheetSnackbarOffsetContext);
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
    <FormFactorWidthContext.Provider value={sheetWidth}>
      <BottomSheetView onLayout={handleLayout}>{children}</BottomSheetView>
    </FormFactorWidthContext.Provider>
  );
};

/**
 * Gorhom `containerComponent` so AppSnackbar renders in the same overlay as the
 * sheet. The screen's own snackbar lives inline in AppView, underneath the sheet
 * overlay, which is why one is needed here (same reason Lightbox owns
 * ImageViewerSnackbar). Offset is sheet height plus a small gap so the toast
 * sits clearly above the handle; the sheet already covers the bottom inset.
 */
export const BottomSheetSnackbarContainer = ({children}: PropsWithChildren) => {
  const [sheetHeight, setSheetHeight] = useState(0);
  const bottomOffset = sheetHeight + styleDefaults.marginSize * 1.5;

  return (
    <BottomSheetSnackbarOffsetContext.Provider value={setSheetHeight}>
      {children}
      <AppSnackbar ignoreBottomInset bottomOffset={bottomOffset} />
    </BottomSheetSnackbarOffsetContext.Provider>
  );
};
