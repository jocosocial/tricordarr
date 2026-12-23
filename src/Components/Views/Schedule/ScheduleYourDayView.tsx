import React, {useMemo} from 'react';
import {StyleSheet, View} from 'react-native';
import {Text} from 'react-native-paper';

import {ScheduleNewMenu} from '#src/Components/Menus/Schedule/ScheduleNewMenu';
import {DayPlannerPage} from '#src/Components/Views/Schedule/DayPlannerPage';
import {useCruise} from '#src/Context/Contexts/CruiseContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {formatCruiseDay} from '#src/Libraries/Time/CruiseCalendar';

interface ScheduleYourDayViewProps {
  /** The cruise day (1-indexed) to show. All Days is not a day, so the caller passes today instead. */
  cruiseDay: number;
}

// The Day Planner page is written for a pager, which this has none of. These are what it calls when nothing is
// listening, and they are stable so the page is not re-rendered by new function identities.
const noop = () => {};
const noopRegister = () => {};
const noSharedOffset = () => null;

/**
 * Your day: what the Day Planner shows for one day (followed events, joined LFGs, private events) as a timeline with
 * overlaps side by side. It is the Day Planner's own page, with its own queries, so a follow or a join that updates the
 * cache shows up here at once, and a tap or long press on an item does what it does in the Day Planner. It scrolls on its own.
 */
export const ScheduleYourDayView = ({cruiseDay}: ScheduleYourDayViewProps) => {
  const {commonStyles} = useStyles();
  const {theme} = useAppTheme();
  const {cruiseDays, portTimeZoneID} = useCruise();
  const day = cruiseDays?.find(d => d.cruiseDay === cruiseDay);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        header: {
          ...commonStyles.flexRow,
          ...commonStyles.alignItemsCenter,
          ...commonStyles.paddingHorizontal,
          ...commonStyles.paddingVerticalSmall,
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: theme.colors.outline,
        },
        heading: {
          ...commonStyles.flex,
        },
        title: {
          ...commonStyles.bold,
        },
      }),
    [commonStyles, theme.colors.outline],
  );

  return (
    <View style={commonStyles.flex}>
      <View style={styles.header}>
        <View style={styles.heading}>
          <Text style={styles.title} variant={'titleMedium'}>
            Your day
          </Text>
          {day && <Text variant={'bodySmall'}>{formatCruiseDay(day, portTimeZoneID, 'dddd, MMM D')}</Text>}
        </View>
        <ScheduleNewMenu cruiseDay={cruiseDay} />
      </View>
      <DayPlannerPage
        key={cruiseDay}
        cruiseDay={cruiseDay}
        variant={'personal'}
        expanded={false}
        isActive={true}
        enabled={true}
        renderTimeline={true}
        onLoaded={noop}
        onActiveControlsChange={noop}
        onRegisterScrollController={noopRegister}
        onScrollSettled={noop}
        getSharedOffset={noSharedOffset}
        onMenuVisibleChange={noop}
      />
    </View>
  );
};
