import React, {type PropsWithChildren, type ReactNode, useMemo} from 'react';
import {StyleSheet, View} from 'react-native';

import {useFormFactor} from '#src/Context/Contexts/FormFactorContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {shouldSplitTodayColumns} from '#src/Libraries/Layout/TodayColumns';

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
  /** Whether any card in `left` is showing. The screen derives it from the same hooks the cards use. */
  showLeft: boolean;
  /** Whether any card in `right` is showing. */
  showRight: boolean;
}

/**
 * Splits cards into two equal columns on expanded widths, but only while both columns have a card showing. With one
 * column empty, or anywhere narrower than expanded, it renders `left` then `right` as plain children of the
 * TodayCardsView, so the cards stack full width in that order with the usual gaps; list cards in the order they should
 * stack. Each column keeps the same gap between cards. The caller passes `showLeft` / `showRight` because a hidden card
 * renders null and a column of nulls would still claim half the row.
 */
export const TodayCardColumns = ({left, right, showLeft, showRight}: TodayCardColumnsProps) => {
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

  if (!shouldSplitTodayColumns({isExpanded, showLeft, showRight})) {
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
