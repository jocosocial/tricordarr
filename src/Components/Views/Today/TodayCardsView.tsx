import React, {type PropsWithChildren, type ReactNode, useMemo} from 'react';
import {StyleSheet, View} from 'react-native';

import {ColumnsView} from '#src/Components/Views/Content/ColumnsView';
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

const columnStyles = StyleSheet.create({inset: {padding: GRID_GAP}});

interface TodayCardColumnsProps {
  /** The cards of each column, top to bottom. Every column has at least one card showing. */
  columns: ReactNode[];
  /** The most the last column takes; the others share what it leaves. Undefined shares the whole row equally. */
  lastColumnMaxWidth?: number;
}

/**
 * Today cards side by side, for a tablet: each column keeps the space between its cards, and the columns start level.
 * `getTodayColumns` decides which card goes in which column.
 */
export const TodayCardColumns = ({columns, lastColumnMaxWidth}: TodayCardColumnsProps) => {
  return (
    <View style={columnStyles.inset}>
      <ColumnsView preset={'equal'} columns={columns} gap={GRID_GAP} lastColumnMaxWidth={lastColumnMaxWidth} />
    </View>
  );
};
