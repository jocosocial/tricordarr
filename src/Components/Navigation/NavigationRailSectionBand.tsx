import React, {useMemo} from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {Text} from 'react-native-paper';
import Animated, {interpolate, type SharedValue, useAnimatedStyle} from 'react-native-reanimated';

import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {
  RAIL_COLLAPSED_WIDTH,
  RAIL_EXPANDED_WIDTH,
  RAIL_ROW_INSET,
  RAIL_SECTION_BAND_HEIGHT,
} from '#src/Libraries/Layout/NavRail';

interface NavigationRailSectionBandProps {
  /** The section's title, shown on the line once the rail is wide enough. */
  title: string;
  /** The rail's animated width, which drives how much of the label has appeared. */
  width: SharedValue<number>;
  /** The left safe-area inset, which the width includes. */
  leftInset: number;
  /** Called when the band is tapped, its title included. */
  onPress: () => void;
}

/**
 * The break between two sections of the rail's list: a fixed-height band holding a hairline. The title sits on the line
 * at the row text inset, and fades in with the rail's width so it is coherent mid-drag. The band is the same height in
 * every state, so no row moves when the rail opens or closes. It is hidden from screen readers, which have the hamburger
 * for the same action.
 */
export const NavigationRailSectionBand = ({title, width, leftInset, onPress}: NavigationRailSectionBandProps) => {
  const {theme} = useAppTheme();
  const styles = useMemo(
    () =>
      StyleSheet.create({
        band: {
          height: RAIL_SECTION_BAND_HEIGHT,
          paddingHorizontal: RAIL_ROW_INSET * 2,
          justifyContent: 'center',
        },
        line: {
          height: StyleSheet.hairlineWidth,
          backgroundColor: theme.colors.outlineVariant,
        },
        labelPosition: {
          position: 'absolute',
          left: RAIL_ROW_INSET * 3,
        },
        label: {
          paddingHorizontal: RAIL_ROW_INSET * 2,
          backgroundColor: theme.colors.elevation.level2,
        },
        labelText: {
          color: theme.colors.onSurfaceVariant,
        },
      }),
    [theme.colors.elevation.level2, theme.colors.onSurfaceVariant, theme.colors.outlineVariant],
  );
  // The label (and the background that breaks the line behind it) is invisible until the rail is most of the way open.
  const labelStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      width.get(),
      [
        leftInset + RAIL_COLLAPSED_WIDTH + (RAIL_EXPANDED_WIDTH - RAIL_COLLAPSED_WIDTH) * 0.5,
        leftInset + RAIL_EXPANDED_WIDTH,
      ],
      [0, 1],
      'clamp',
    ),
  }));

  return (
    <Pressable
      style={styles.band}
      onPress={onPress}
      accessibilityElementsHidden={true}
      importantForAccessibility={'no-hide-descendants'}>
      <View style={styles.line} />
      <View style={styles.labelPosition}>
        <Animated.View style={labelStyle}>
          <View style={styles.label}>
            <Text variant={'labelSmall'} style={styles.labelText} numberOfLines={1}>
              {title}
            </Text>
          </View>
        </Animated.View>
      </View>
    </Pressable>
  );
};
