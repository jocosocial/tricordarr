import React, {type ReactElement, useCallback, useMemo, useState} from 'react';
import {StyleSheet, View} from 'react-native';
import {Text, TouchableRipple} from 'react-native-paper';

import {AppIcon} from '#src/Components/Icons/AppIcon';
import {ScheduleGridRowView} from '#src/Components/Lists/Schedule/ScheduleGridRowView';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {AppIcons} from '#src/Enums/Icons';
import type {ScheduleListItem} from '#src/Libraries/Outbox/OutboxSchedule';
import {GRID_CARD_GAP, type GridRow} from '#src/Libraries/ScheduleGridRows';

interface ScheduleLongItemsStripProps<TItem extends ScheduleListItem> {
  /** The long items, in list order. */
  items: TItem[];
  /** The same items laid out in rows, for when the strip is open. */
  rows: GridRow<TItem>[];
  columns: number;
  renderCard: (item: TItem) => ReactElement;
  getItemKey: (item: TItem) => string;
}

/** The side padding of the grid, so the strip lines up with the cards below it. */
const STRIP_SIDE_PADDING = 16;

/**
 * The strip above the grid for the items that run most of the day ("13 running all day"): their names on one line, and
 * a tap opens them as cards. They would otherwise sit at the top of every hour they cover and push the schedule down.
 */
export const ScheduleLongItemsStrip = <TItem extends ScheduleListItem>({
  items,
  rows,
  columns,
  renderCard,
  getItemKey,
}: ScheduleLongItemsStripProps<TItem>) => {
  const {commonStyles} = useStyles();
  const {theme} = useAppTheme();
  const [open, setOpen] = useState(false);
  const toggle = useCallback(() => setOpen(value => !value), []);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        wrapper: {
          paddingHorizontal: STRIP_SIDE_PADDING,
          paddingTop: GRID_CARD_GAP,
        },
        strip: {
          ...commonStyles.flexRow,
          ...commonStyles.alignItemsCenter,
          minHeight: 44,
          paddingHorizontal: GRID_CARD_GAP,
          gap: GRID_CARD_GAP,
          borderRadius: 8,
          backgroundColor: theme.colors.surfaceVariant,
        },
        count: {
          ...commonStyles.bold,
          color: theme.colors.onSurfaceVariant,
        },
        names: {
          ...commonStyles.flex,
          color: theme.colors.onSurfaceVariant,
        },
      }),
    [commonStyles, theme.colors.onSurfaceVariant, theme.colors.surfaceVariant],
  );

  const names = useMemo(() => items.map(item => item.title).join(', '), [items]);

  return (
    <View>
      <View style={styles.wrapper}>
        <TouchableRipple
          onPress={toggle}
          accessibilityRole={'button'}
          accessibilityLabel={`${items.length} running all day`}
          accessibilityState={{expanded: open}}
          testID={'scheduleLongItemsStrip-button'}
          style={styles.strip}>
          <>
            <AppIcon icon={AppIcons.eventsActive} color={theme.colors.onSurfaceVariant} small={true} />
            <Text style={styles.count} variant={'bodyMedium'}>{`${items.length} running all day`}</Text>
            {!open && (
              <Text style={styles.names} variant={'bodyMedium'} numberOfLines={1}>
                {names}
              </Text>
            )}
            {open && <View style={commonStyles.flex} />}
            <AppIcon icon={open ? AppIcons.chevronUp : AppIcons.chevronDown} color={theme.colors.onSurfaceVariant} />
          </>
        </TouchableRipple>
      </View>
      {open &&
        rows.map(row => (
          <ScheduleGridRowView
            key={row.key}
            row={row}
            columns={columns}
            label={''}
            showTimeColumn={false}
            renderCard={renderCard}
            getItemKey={getItemKey}
          />
        ))}
    </View>
  );
};
