import React, {Children, type PropsWithChildren, useMemo} from 'react';
import {StyleSheet, View} from 'react-native';

import {useStyles} from '#src/Context/Contexts/StyleContext';

interface DailyThemeCardListProps {
  /** How many cards side by side. More than one lays the cards out as a grid, filled row by row. */
  columns?: number;
}

/**
 * The single owner of spacing for a list of `DailyThemeCard`s: a column with one gap between cards and the same inset
 * on all four sides, so the first card clears whatever header sits above it. Cards are its direct children and own no
 * outer spacing. Used wherever themes are listed, such as the Daily Themes screen and the schedule preview.
 *
 * As a grid, the gap between cards and at the edges is the grid gap that `getGridColumnCount` assumes, so the count
 * the caller worked out is the count that fits.
 */
export const DailyThemeCardList = ({columns = 1, children}: PropsWithChildren<DailyThemeCardListProps>) => {
  const {commonStyles} = useStyles();
  const styles = useMemo(
    () =>
      StyleSheet.create({
        list: {
          ...commonStyles.gapSmall,
          ...commonStyles.paddingSmall,
        },
        // Cells add 8 on every side, so the grid's 8 padding makes the 16 edge that the 16 between cards matches.
        grid: {
          ...commonStyles.paddingSmall,
          ...commonStyles.flexRow,
          ...commonStyles.flexWrap,
          ...commonStyles.alignItemsStart,
        },
        cell: {
          ...commonStyles.paddingSmall,
          width: `${100 / Math.max(1, columns)}%`,
        },
      }),
    [commonStyles, columns],
  );

  if (columns <= 1) {
    return <View style={styles.list}>{children}</View>;
  }

  return (
    <View style={styles.grid}>
      {Children.map(children, child => (
        <View style={styles.cell}>{child}</View>
      ))}
    </View>
  );
};
