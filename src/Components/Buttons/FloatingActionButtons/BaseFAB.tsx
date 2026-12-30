import React from 'react';
import {type StyleProp, StyleSheet, View, type ViewStyle} from 'react-native';
import {FAB} from 'react-native-paper';
import type {IconSource} from 'react-native-paper/lib/typescript/components/Icon';

import {AppBadge} from '#src/Components/Badges/AppBadge';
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
  /** What a screen reader says instead of the label. */
  accessibilityLabel?: string;
  /** A count shown on the corner of the button. */
  badge?: number;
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
  accessibilityLabel,
  badge,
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

  // Above the bottom safe-area inset when the screen runs under it (tablet without a bottom bar).
  const bottom = (snackbarPayload ? styleDefaults.overScrollHeight * 0.75 : 0) + screenBottomInset;
  const fill = backgroundColor
    ? backgroundColor
    : asPrivilegedUser
      ? theme.colors.errorContainer
      : theme.colors.inverseSurface;

  const styles = StyleSheet.create({
    fab: {
      ...commonStyles.fabBase,
      backgroundColor: fill,
      bottom: bottom,
    },
    // A badged button is positioned by a wrapper, so the badge can hang off the button's corner.
    badgeContainer: {
      ...commonStyles.fabBase,
      bottom: bottom,
    },
    badgedFab: {
      backgroundColor: fill,
    },
    badge: {
      position: 'absolute',
      top: -6,
      right: -6,
      // Android draws by elevation, and the button's own would otherwise cover the badge.
      elevation: 8,
      zIndex: 1,
    },
  });

  const button = (
    <FAB
      testID={testID}
      accessibilityLabel={accessibilityLabel}
      icon={icon}
      style={[badge === undefined ? styles.fab : styles.badgedFab, style]}
      onPress={onPress}
      color={colorInternal}
      label={label && showLabel ? label : undefined}
    />
  );

  return (
    <CappedTextScope>
      {badge === undefined ? (
        button
      ) : (
        <View style={styles.badgeContainer}>
          {button}
          <AppBadge style={styles.badge}>{badge}</AppBadge>
        </View>
      )}
    </CappedTextScope>
  );
};
