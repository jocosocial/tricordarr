import React, {type PropsWithChildren, type ReactNode, useMemo} from 'react';
import {StyleSheet, View} from 'react-native';

import {useStyles} from '#src/Context/Contexts/StyleContext';
import {GRID_GAP} from '#src/Libraries/Layout/GridColumns';

/**
 * The single owner of Today screen card spacing: a column with one gap between cards and the same inset on all four
 * sides. Cards are its direct children, own no outer spacing, and return null when hidden, so a hidden card leaves no
 * gap and whichever card ends up first still gets the top inset.
 */
export const TodayCardsView = ({children}: PropsWithChildren) => {
  const {commonStyles} = useStyles();
  const styles = useMemo(
    () =>
      StyleSheet.create({
        cards: {
          ...commonStyles.gapSmall,
          ...commonStyles.paddingSmall,
        },
      }),
    [commonStyles],
  );

  return <View style={styles.cards}>{children}</View>;
};

interface TodayCardColumnsProps {
  /** The cards of each column, top to bottom. Every column has at least one card showing. */
  columns: ReactNode[];
  /** The most the last column takes; the others share what it leaves. Undefined shares the whole row equally. */
  lastColumnMaxWidth?: number;
}

/**
 * Today cards side by side, for a tablet: each column keeps the space between its cards, and the columns start level.
 * `getTodayColumns` decides which card goes in which column. The widths are flexible, never computed, so the columns
 * follow the rail while it moves.
 */
export const TodayCardColumns = ({columns, lastColumnMaxWidth}: TodayCardColumnsProps) => {
  const {commonStyles} = useStyles();
  const styles = useMemo(() => {
    const column = {minWidth: 0, gap: GRID_GAP};
    return StyleSheet.create({
      row: {
        ...commonStyles.flexRow,
        ...commonStyles.alignItemsStart,
        gap: GRID_GAP,
        padding: GRID_GAP,
      },
      column: {...commonStyles.flex, ...column},
      lastColumn: {...commonStyles.flex, ...column, maxWidth: lastColumnMaxWidth},
    });
  }, [commonStyles, lastColumnMaxWidth]);

  return (
    <View style={styles.row}>
      {columns.map((cards, index) => (
        <View key={index} style={index === columns.length - 1 ? styles.lastColumn : styles.column}>
          {cards}
        </View>
      ))}
    </View>
  );
};
