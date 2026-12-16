import React from 'react';
import {type ColorValue, type StyleProp, StyleSheet, View, type ViewStyle} from 'react-native';
import {Text} from 'react-native-paper';

import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useTextScale} from '#src/Context/Contexts/TextScaleContext';
import {capTextScale} from '#src/Libraries/TextScale';

interface EventBannerViewProps {
  label: string;
  color: ColorValue;
  backgroundColor: ColorValue;
  style?: StyleProp<ViewStyle>;
}

/**
 * "Now" / "Soon" banner on schedule cards.
 *
 * Rotation was previously on Text; on some
 * devices the first paint happened before layout, so the transform rendered wrong.
 * Fix: minHeight so the container is never zero on first paint, and apply rotation
 * to a wrapper View (with explicit dimensions) instead of the Text.
 */
export const EventCardMarkerView = ({label, color, backgroundColor, style}: EventBannerViewProps) => {
  const {commonStyles, styleDefaults} = useStyles();

  // Chrome-sized: the strip is a fixed width beside the card, so its label stops growing at the chrome cap. The label
  // and the strip grow together so a longer word still fits on one line.
  const chromeTextScale = capTextScale(useTextScale());
  const bannerWidth = styleDefaults.marginSize * 2 * chromeTextScale.scale;
  const styles = StyleSheet.create({
    markerView: {
      ...commonStyles.flexRow,
      ...commonStyles.roundedBorderCardLeft,
      ...commonStyles.heightFull,
      minWidth: bannerWidth,
      width: bannerWidth,
      minHeight: bannerWidth, // Avoid zero height on first paint (parent may not have laid out yet).
      backgroundColor: backgroundColor,
    },
    markerContainer: {
      ...commonStyles.justifyCenter,
    },
    rotatedWrapper: {
      // Rotate the View, not the Text—more reliable when layout is async.
      transform: [{rotate: '90deg'}],
      width: bannerWidth,
      minHeight: bannerWidth,
    },
    markerText: {
      color: color,
      fontSize: chromeTextScale.toToken(16),
      ...commonStyles.paddingVertical,
      width: bannerWidth,
      ...commonStyles.bold,
    },
  });

  return (
    <View style={[styles.markerView, style]}>
      <View style={styles.markerContainer}>
        <View style={styles.rotatedWrapper}>
          <Text style={styles.markerText} numberOfLines={1}>
            {label}
          </Text>
        </View>
      </View>
    </View>
  );
};
