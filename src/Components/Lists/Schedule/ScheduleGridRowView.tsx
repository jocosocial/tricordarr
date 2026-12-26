import React, {type ReactElement, useMemo} from 'react';
import {StyleSheet, View} from 'react-native';
import {Text} from 'react-native-paper';

import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import type {ScheduleListItem} from '#src/Libraries/Outbox/OutboxSchedule';
import {GRID_CARD_GAP, GRID_GUTTER_WIDTH, type GridRow} from '#src/Libraries/ScheduleGridRows';

/** The side padding of the list, which the start time column and the cards sit inside. */
const GRID_SIDE_PADDING = 16;
/** The start time column. Together with the side padding on both sides, this is GRID_GUTTER_WIDTH. */
const GRID_TIME_COLUMN_WIDTH = GRID_GUTTER_WIDTH - 2 * GRID_SIDE_PADDING;

export interface ScheduleGridRowViewProps<TItem extends ScheduleListItem> {
  row: GridRow<TItem>;
  columns: number;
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
 * Cells share the row's width evenly, and a short row leaves its columns empty so cards keep one size down the page.
 */
const ScheduleGridRowViewInternal = <TItem extends ScheduleListItem>({
  row,
  columns,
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
          ...commonStyles.flex,
          minWidth: 0,
        },
      }),
    [commonStyles, theme.colors.outline],
  );

  const fillers = Array.from({length: Math.max(0, columns - row.cells.length)}, (_, i) => i);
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
      {fillers.map(i => (
        <View key={`filler-${i}`} style={styles.cell} />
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
