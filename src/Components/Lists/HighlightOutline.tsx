import React, {useMemo} from 'react';
import {StyleSheet, View} from 'react-native';

import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';

/**
 * Outlines its parent to point it out, such as the setting that Settings search opened. It has no fill, so it can't be
 * mistaken for a selected row or segment, and it takes no room and no touches.
 */
export const HighlightOutline = () => {
  const {commonStyles, styleDefaults} = useStyles();
  const {theme} = useAppTheme();
  const styles = useMemo(
    () =>
      StyleSheet.create({
        outline: {
          ...commonStyles.roundedBorderCard,
          position: 'absolute',
          top: 0,
          bottom: 0,
          left: 0,
          right: 0,
          borderWidth: styleDefaults.highlightBorderWidth,
          borderColor: theme.colors.primary,
        },
      }),
    [commonStyles, styleDefaults.highlightBorderWidth, theme.colors.primary],
  );
  return <View pointerEvents={'none'} style={styles.outline} />;
};
