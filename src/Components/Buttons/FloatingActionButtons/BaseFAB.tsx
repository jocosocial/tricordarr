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
        label={label && showLabel ? label : undefined}
      />
    </CappedTextScope>
  );
};
