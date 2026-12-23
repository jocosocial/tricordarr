import React from 'react';
import {type StyleProp, StyleSheet, type ViewStyle} from 'react-native';
import {FAB} from 'react-native-paper';
import type {IconSource} from 'react-native-paper/lib/typescript/components/Icon';

import {useElevation} from '#src/Context/Contexts/ElevationContext';
import {useScreenBottomInset} from '#src/Context/Contexts/ScreenBottomInsetContext';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {CappedTextScope} from '#src/Context/Providers/CappedTextScope';
import {LIST_PANE_FAB_MARGIN, LIST_PANE_FAB_SIZE} from '#src/Libraries/Layout/ShellLayout';
import {usePane} from '#src/Navigation/Split/Panes';

interface BaseFABProps {
  icon?: IconSource;
  style?: StyleProp<ViewStyle>;
  color?: string;
  backgroundColor?: string;
  onPress: () => void;
  label?: string;
  showLabel?: boolean;
  testID: string;
}

/**
 * The floating action button. In the list pane of a split view it is a small round button with no label, so it covers
 * little of a narrow list (the list leaves room for it below its last row: `AppFlashList`'s `clearFab`).
 */
export const BaseFAB = ({
  icon = 'plus',
  backgroundColor,
  color,
  onPress,
  style,
  label,
  showLabel = true,
  testID,
}: BaseFABProps) => {
  const {theme} = useAppTheme();
  const {asPrivilegedUser} = useElevation();
  const {commonStyles, styleDefaults} = useStyles();
  const {snackbarPayload} = useSnackbar();
  const screenBottomInset = useScreenBottomInset();
  const compact = usePane() === 'list';

  const colorInternal = color
    ? color
    : asPrivilegedUser
      ? theme.colors.onErrorContainer
      : theme.colors.inverseOnSurface;

  const styles = StyleSheet.create({
    fab: {
      ...commonStyles.fabBase,
      backgroundColor: backgroundColor
        ? backgroundColor
        : asPrivilegedUser
          ? theme.colors.errorContainer
          : theme.colors.inverseSurface,
      ...(compact ? {margin: LIST_PANE_FAB_MARGIN, borderRadius: LIST_PANE_FAB_SIZE / 2} : undefined),
      // Above the bottom safe-area inset when the screen runs under it (tablet without a bottom bar).
      bottom: (snackbarPayload ? styleDefaults.overScrollHeight * 0.75 : 0) + screenBottomInset,
    },
  });

  return (
    <CappedTextScope>
      <FAB
        testID={testID}
        icon={icon}
        style={[styles.fab, style]}
        onPress={onPress}
        color={colorInternal}
        size={compact ? 'small' : undefined}
        label={label && showLabel && !compact ? label : undefined}
      />
    </CappedTextScope>
  );
};
