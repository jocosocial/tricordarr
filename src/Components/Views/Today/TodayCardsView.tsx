import React, {type PropsWithChildren, type ReactNode, useMemo} from 'react';
import {StyleSheet, View} from 'react-native';

import {useFormFactor} from '#src/Context/Contexts/FormFactorContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';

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
  left: ReactNode;
  right: ReactNode;
}

/**
 * Splits cards into two columns on expanded widths. Anywhere else it renders `left` then `right` as plain children of
 * the TodayCardsView, so the stacked order and gaps are unchanged; list cards in the order they should stack.
 * Each column keeps the same gap between cards, and a column whose cards are all hidden takes no space.
 */
export const TodayCardColumns = ({left, right}: TodayCardColumnsProps) => {
  const {commonStyles} = useStyles();
  const {isExpanded} = useFormFactor();
  const styles = useMemo(
    () =>
      StyleSheet.create({
        row: {
          ...commonStyles.flexRow,
          ...commonStyles.alignItemsStart,
          ...commonStyles.gapSmall,
        },
        column: {
          ...commonStyles.flex,
          ...commonStyles.gapSmall,
        },
      }),
    [commonStyles],
  );

  if (!isExpanded) {
    return (
      <>
        {left}
        {right}
      </>
    );
  }

  return (
    <View style={styles.row}>
      <View style={styles.column}>{left}</View>
      <View style={styles.column}>{right}</View>
    </View>
  );
};
