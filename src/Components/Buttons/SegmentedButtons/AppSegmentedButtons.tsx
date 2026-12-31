import React, {type ComponentProps, useMemo} from 'react';
import {StyleSheet, View} from 'react-native';
import {SegmentedButtons} from 'react-native-paper';

import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {CappedTextScope} from '#src/Context/Providers/CappedTextScope';

const BORDER_WIDTH = 1;

type AppSegmentedButtonsProps = ComponentProps<typeof SegmentedButtons>;

// Overrides of what Paper sets per segment. No segment draws its own border or corner, and none has a minimum width:
// segments stay equal shares of the group, which the dividers rely on, however many there are.
const flatSegmentStyle = {
  borderWidth: 0,
  borderRadius: 0,
  borderTopLeftRadius: 0,
  borderTopRightRadius: 0,
  borderBottomLeftRadius: 0,
  borderBottomRightRadius: 0,
  minWidth: 0,
} as const;

/**
 * Drop-in replacement for Paper's SegmentedButtons that draws one rounded outer border around the whole group and
 * separate absolutely positioned dividers between segments. Paper gives every segment its own rounded, unequal-sided
 * border, which Fabric on iPad renders as a faint gradient bleeding into the neighboring segment. Here segments have
 * no border or radius of their own and the outer border and dividers use uniform widths only.
 */
export const AppSegmentedButtons = ({buttons, style, theme: themeOverride, ...rest}: AppSegmentedButtonsProps) => {
  const {theme: appTheme} = useAppTheme();
  const theme = themeOverride ?? appTheme;
  const borderColor = theme.colors.outline;
  // Matches Paper's MD3 segment corner radius.
  const borderRadius = 5 * theme.roundness;

  const styles = useMemo(
    () =>
      StyleSheet.create({
        outer: {
          borderWidth: BORDER_WIDTH,
          borderColor,
          borderRadius,
          overflow: 'hidden',
        },
        divider: {
          position: 'absolute',
          top: 0,
          bottom: 0,
          width: BORDER_WIDTH,
          backgroundColor: borderColor,
        },
      }),
    [borderColor, borderRadius],
  );

  const flatButtons = useMemo(
    () => buttons.map(button => ({...button, style: {...StyleSheet.flatten(button.style), ...flatSegmentStyle}})),
    [buttons],
  );

  // Segments are equal width (flex: 1), so the divider before segment i sits at i/n of the width.
  const dividerOffsets = useMemo(
    () => buttons.slice(1).map((_, i) => `${((i + 1) / buttons.length) * 100}%` as const),
    [buttons],
  );

  return (
    <View style={style}>
      <View style={styles.outer}>
        <CappedTextScope>
          <SegmentedButtons {...rest} theme={themeOverride} buttons={flatButtons} />
        </CappedTextScope>
        {dividerOffsets.map(left => (
          <View key={left} pointerEvents={'none'} style={{...styles.divider, left}} />
        ))}
      </View>
    </View>
  );
};
