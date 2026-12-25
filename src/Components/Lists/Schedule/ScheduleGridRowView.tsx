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
  /** The start time of the row's group, shown on the first row of it. Empty for none. */
  label: string;
  /** Whether to keep the start time column. Without it the cards start at the list's edge. */
  showTimeColumn?: boolean;
  renderCard: (item: TItem) => ReactElement;
  getItemKey: (item: TItem) => string;
}

/**
 * One line of the grid. The first row of a group is under a rule and carries the start time; the rest line up under it.
 * The rule stops at the side padding, and there is a gap between it and the cards on both sides of it.
 * Cells share the row's width evenly, and a short row leaves its columns empty so cards keep one size down the page.
 */
const ScheduleGridRowViewInternal = <TItem extends ScheduleListItem>({
  row,
  columns,
  label,
  showTimeColumn = true,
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
        cells: {
          ...commonStyles.flex,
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
  const rowStyle = useMemo(
    () => (row.isGroupStart ? {...styles.row, ...styles.groupStart} : styles.row),
    [row.isGroupStart, styles.row, styles.groupStart],
  );

  return (
    <View style={rowStyle}>
      {showTimeColumn && (
        <View style={styles.time}>
          {row.isGroupStart && label ? (
            <Text style={styles.timeText} variant={'titleSmall'}>
              {label}
            </Text>
          ) : null}
        </View>
      )}
      <View style={styles.cells}>
        {row.cells.map(cell => (
          <View key={getItemKey(cell.item)} style={styles.cell}>
            {renderCard(cell.item)}
          </View>
        ))}
        {fillers.map(i => (
          <View key={`filler-${i}`} style={styles.cell} />
        ))}
      </View>
    </View>
  );
};

export const ScheduleGridRowView = React.memo(ScheduleGridRowViewInternal) as typeof ScheduleGridRowViewInternal;
