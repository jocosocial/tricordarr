import React, {useMemo} from 'react';
import {StyleSheet, View} from 'react-native';

import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';

interface ScheduleItemHighlightViewProps {
  /** Corner radius to match the card underneath. Defaults to the radius of a Paper Card. */
  borderRadius?: number;
  /**
   * `marked` is red, for the item a screen is about. `open` is the text color, for the item open in the pane beside the
   * list, which is a place and not a warning.
   */
  variant?: 'marked' | 'open';
}

/**
 * Border drawn over a schedule card to mark it, by default in the ship map location highlight's red. An overlay rather
 * than the card's own border, so it takes no space from the card's content. The parent must fit the card exactly.
 */
export const ScheduleItemHighlightView = ({borderRadius, variant = 'marked'}: ScheduleItemHighlightViewProps) => {
  const {theme} = useAppTheme();
  const {styleDefaults} = useStyles();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        highlight: {
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          borderRadius: borderRadius ?? theme.roundness * 3,
          borderWidth: styleDefaults.highlightBorderWidth,
          borderColor: variant === 'open' ? theme.colors.onBackground : theme.colors.twitarrNegativeButton,
        },
      }),
    [borderRadius, styleDefaults.highlightBorderWidth, theme.roundness, theme.colors, variant],
  );

  return <View style={styles.highlight} pointerEvents={'none'} />;
};
