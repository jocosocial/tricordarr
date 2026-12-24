import {BottomSheetModal} from '@gorhom/bottom-sheet';
import React, {type PropsWithChildren, useEffect, useMemo} from 'react';
import {StyleSheet, View} from 'react-native';
import {Text} from 'react-native-paper';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {BottomSheetSnackbarContainer} from '#src/Components/Sheets/BottomSheetSnackbarContainer';
import {MeasuredBottomSheetView} from '#src/Components/Sheets/MeasuredBottomSheetView';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useTextScale} from '#src/Context/Contexts/TextScaleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {styleDefaults} from '#src/Context/Providers/StyleProvider';
import {useBottomSheetModalPresentation} from '#src/Hooks/UI/useBottomSheetModalPresentation';

const handleHeight = 24;
const titleHeight = 24;
const paperButtonHeight = 40;
const layoutBuffer = 16;
/** How far a touch moves before it counts as a drag of the sheet or a scroll of a row in it. */
const dragThreshold: [number, number] = [-10, 10];

/** Vertical gap between the sheet's rows. Add one per extra row in `extraHeight`. */
export const bottomSheetItemGap = styleDefaults.marginSize / 2;
/** Width of the sheet's buttons and rows. */
export const bottomSheetItemWidth = 280;

interface AppBottomSheetProps extends PropsWithChildren {
  title: string;
  isPresented: boolean;
  onDismiss: () => void;
  /** Number of AppBottomSheetButtons in the sheet, used to size it. */
  buttonCount: number;
  /** Height of any other rows, including their gaps. The sheet re-snaps when this changes. */
  extraHeight?: number;
  enableOverDrag?: boolean;
  /** Set when the sheet holds a row that scrolls sideways, so that a sideways drag goes to the row and not the sheet. */
  scrollsSideways?: boolean;
}

/**
 * Modal bottom sheet with a title above the children. A single snap point fits the title,
 * `buttonCount` buttons and `extraHeight`, so the sheet can't be dragged taller.
 * Closes on Android Back, on any navigation (such as an incoming link or a notification tap),
 * on a backdrop tap or on pan down. Renders snackbars above itself.
 */
export const AppBottomSheet = ({
  title,
  isPresented,
  onDismiss,
  buttonCount,
  extraHeight = 0,
  enableOverDrag,
  scrollsSideways = false,
  children,
}: AppBottomSheetProps) => {
  const {
    sheetRef,
    isSheetOpenRef,
    backdropComponent,
    onDismiss: handleDismiss,
  } = useBottomSheetModalPresentation(isPresented, onDismiss);
  const {theme} = useAppTheme();
  const {commonStyles} = useStyles();
  const insets = useSafeAreaInsets();
  const {toToken} = useTextScale();

  const snapPoints = useMemo(() => {
    const paddingBottom = insets.bottom + styleDefaults.marginSize;
    return [
      handleHeight +
        titleHeight +
        paperButtonHeight * buttonCount +
        bottomSheetItemGap * buttonCount +
        extraHeight +
        paddingBottom +
        layoutBuffer,
    ];
  }, [insets.bottom, buttonCount, extraHeight]);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        content: {
          ...commonStyles.alignItemsCenter,
          ...commonStyles.paddingHorizontal,
          ...commonStyles.gapSmall,
          paddingBottom: insets.bottom + styleDefaults.marginSize,
        },
        title: {
          ...commonStyles.bold,
          color: theme.colors.onBackground,
          fontSize: toToken(18),
        },
        background: {
          backgroundColor: theme.colors.surface,
        },
        handleIndicator: {
          backgroundColor: theme.colors.onSurfaceVariant,
        },
      }),
    [
      commonStyles,
      insets.bottom,
      theme.colors.onBackground,
      theme.colors.onSurfaceVariant,
      theme.colors.surface,
      toToken,
    ],
  );

  /**
   * Snap to the current (single) height after it changes, such as when content is shown or hidden.
   * Skip while closed so a dismiss-time reset does not present() from the bottom.
   */
  useEffect(() => {
    if (!isSheetOpenRef.current) {
      return;
    }
    sheetRef.current?.snapToIndex(0);
  }, [isSheetOpenRef, sheetRef, snapPoints]);

  return (
    <BottomSheetModal
      ref={sheetRef}
      index={0}
      snapPoints={snapPoints}
      enableDynamicSizing={false}
      enableOverDrag={enableOverDrag}
      enablePanDownToClose={true}
      activeOffsetY={scrollsSideways ? dragThreshold : undefined}
      failOffsetX={scrollsSideways ? dragThreshold : undefined}
      onDismiss={handleDismiss}
      containerComponent={BottomSheetSnackbarContainer}
      backdropComponent={backdropComponent}
      backgroundStyle={styles.background}
      handleIndicatorStyle={styles.handleIndicator}>
      <MeasuredBottomSheetView>
        <View style={styles.content}>
          <Text style={styles.title}>{title}</Text>
          {children}
        </View>
      </MeasuredBottomSheetView>
    </BottomSheetModal>
  );
};
