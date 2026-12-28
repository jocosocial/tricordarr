import React, {type ReactElement, useMemo} from 'react';
import {StyleSheet, View} from 'react-native';
import {Text} from 'react-native-paper';

import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import type {ScheduleListItem} from '#src/Libraries/Outbox/OutboxSchedule';
import {GRID_CARD_GAP, GRID_SIDE_PADDING, GRID_TIME_COLUMN_WIDTH, type GridRow} from '#src/Libraries/ScheduleGridRows';

export interface ScheduleGridRowViewProps<TItem extends ScheduleListItem> {
  row: GridRow<TItem>;
  /** The width of every card in dp, from `getGridCardWidth`. */
  cardWidth: number;
  /** What the row's group is, such as its start time or its day, shown on the first row of it. Empty for none. */
  label: string;
  /**
   * Where the label goes: in a column beside the cards (a start time), in a band above them (a day), or nowhere, where the
   * cards start at the list's edge.
   */
  labelPlacement?: 'column' | 'band' | 'none';
  renderCard: (item: TItem) => ReactElement;
  getItemKey: (item: TItem) => string;
}

/**
 * One line of the grid. The first row of a group is under a rule and carries its label, beside the cards or above them;
 * the rest line up under it.
 * The rule stops at the side padding, and there is a gap between it and the cards on both sides of it.
 * Every card has the same width, packed to the left, so a card in a column that stays never moves or resizes.
 */
const ScheduleGridRowViewInternal = <TItem extends ScheduleListItem>({
  row,
  cardWidth,
  label,
  labelPlacement = 'column',
  renderCard,
  getItemKey,
}: ScheduleGridRowViewProps<TItem>) => {
  const {commonStyles} = useStyles();
  const {theme} = useAppTheme();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        row: {
          ...commonStyles.flexRow,
          marginHorizontal: GRID_SIDE_PADDING,
          paddingBottom: GRID_CARD_GAP,
        },
        groupStart: {
          paddingTop: GRID_CARD_GAP,
          borderTopWidth: StyleSheet.hairlineWidth,
          borderTopColor: theme.colors.outline,
        },
        time: {
          width: GRID_TIME_COLUMN_WIDTH,
          paddingRight: GRID_CARD_GAP,
        },
        timeText: {
          ...commonStyles.bold,
        },
        band: {
          paddingBottom: GRID_CARD_GAP,
        },
        banded: {
          ...commonStyles.flexColumn,
        },
        cells: {
          ...commonStyles.flex,
          ...commonStyles.flexRow,
          gap: GRID_CARD_GAP,
        },
        cellsBanded: {
          ...commonStyles.flexRow,
          gap: GRID_CARD_GAP,
        },
        cell: {
          width: cardWidth,
        },
      }),
    [commonStyles, theme.colors.outline, cardWidth],
  );

  const isBand = labelPlacement === 'band';
  const rowStyle = useMemo(() => {
    const base = isBand ? {...styles.row, ...styles.banded} : styles.row;
    return row.isGroupStart ? {...base, ...styles.groupStart} : base;
  }, [isBand, row.isGroupStart, styles.row, styles.banded, styles.groupStart]);
  const labelText =
    row.isGroupStart && label ? (
      <Text style={styles.timeText} variant={'titleSmall'}>
        {label}
      </Text>
    ) : null;
  // A band row stacks its label over the cells, so the cells must not stretch to fill it.
  const cells = (
    <View style={isBand ? styles.cellsBanded : styles.cells}>
      {row.cells.map(cell => (
        <View key={getItemKey(cell.item)} style={styles.cell}>
          {renderCard(cell.item)}
        </View>
      ))}
    </View>
  );

  return (
    <View style={rowStyle}>
      {labelPlacement === 'column' && <View style={styles.time}>{labelText}</View>}
      {isBand && labelText && <View style={styles.band}>{labelText}</View>}
      {cells}
    </View>
  );
};

export const ScheduleGridRowView = React.memo(ScheduleGridRowViewInternal) as typeof ScheduleGridRowViewInternal;
