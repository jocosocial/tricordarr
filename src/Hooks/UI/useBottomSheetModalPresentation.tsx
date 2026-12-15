import {BottomSheetBackdrop, type BottomSheetBackdropProps, type BottomSheetModal} from '@gorhom/bottom-sheet';
import {useBackHandler} from '@react-native-community/hooks';
import React, {useCallback, useEffect, useRef} from 'react';

import {navigationRef} from '#src/Libraries/NavigationRef';

/**
 * Drives a Gorhom BottomSheetModal from an `isPresented` flag, the way every app sheet behaves:
 * presents when the flag turns on, closes on Android Back, on any navigation (such as an incoming
 * link or a notification tap) and on a backdrop tap, and calls `onDismiss` once Gorhom has actually
 * closed. Spread the returned props onto the BottomSheetModal.
 */
export const useBottomSheetModalPresentation = (isPresented: boolean, onDismiss: () => void) => {
  const sheetRef = useRef<BottomSheetModal>(null);
  // Gorhom's presented state, which can outlast isPresented when Open in Browser
  // backgrounds the app.
  const isSheetOpenRef = useRef(false);

  /**
   * Present only when opening. Never call dismiss() while the modal is still
   * unmounted — that leaves Gorhom stuck in DISMISSING so later present() calls
   * never render.
   */
  useEffect(() => {
    if (isPresented) {
      sheetRef.current?.present();
      isSheetOpenRef.current = true;
    }
  }, [isPresented]);

  /**
   * Dismiss only while Gorhom has the sheet open, so it does not stick in DISMISSING.
   */
  const dismissIfOpen = useCallback(() => {
    if (!isSheetOpenRef.current) {
      return false;
    }
    sheetRef.current?.dismiss();
    return true;
  }, []);

  // Close the sheet on Android Back before navigation or the root exit guard.
  useBackHandler(dismissIfOpen);

  /**
   * Close the sheet on any navigation so it doesn't stay open over the new screen.
   */
  useEffect(() => {
    if (!isPresented) {
      return;
    }
    return navigationRef.addListener('state', () => {
      dismissIfOpen();
    });
  }, [isPresented, dismissIfOpen]);

  /**
   * Overlay tap target so the sheet can be dismissed without dragging.
   */
  const backdropComponent = useCallback((props: BottomSheetBackdropProps) => {
    return <BottomSheetBackdrop {...props} appearsOnIndex={0} disappearsOnIndex={-1} pressBehavior={'close'} />;
  }, []);

  /**
   * Clear the presented ref only when Gorhom actually closes, then notify the owner.
   */
  const handleDismiss = useCallback(() => {
    isSheetOpenRef.current = false;
    onDismiss();
  }, [onDismiss]);

  return {sheetRef, isSheetOpenRef, dismissIfOpen, backdropComponent, onDismiss: handleDismiss};
};
