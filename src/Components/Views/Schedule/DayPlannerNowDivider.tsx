import React, {useMemo} from 'react';
import {StyleSheet, View} from 'react-native';

import {useCruise} from '#src/Context/Contexts/CruiseContext';
import {DAY_PLANNER_CONFIG, useDayPlanner} from '#src/Context/Contexts/DayPlannerContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {useDayPlannerMetrics} from '#src/Hooks/Events/useDayPlannerMetrics';
import {useServerProfile} from '#src/Hooks/Server/useServerProfile';
import {useTimeZone} from '#src/Hooks/Time/useTimeZone';
import useDateTime from '#src/Libraries/DateTime';
import {getApparentNow} from '#src/Libraries/Time/ApparentNow';

interface DayPlannerNowDividerProps {
  /** Start of the displayed day (for pixel offset calculation) */
  dayStart: Date;
  /** End of the displayed day. The day is not always 24 hours. */
  dayEnd: Date;
  /** Total height of the timeline in pixels; the line is hidden when now falls past it. */
  timelineHeight: number;
  /** The cruise day being viewed (1-indexed) */
  selectedCruiseDay: number | undefined;
}

/**
 * Renders a "now" indicator on the day planner timeline when viewing today's
 * effective cruise day. Uses the same logic as getScrollOffsetForTimeOfDay
 * so the line and "scroll to now" stay in sync.
 */
export const DayPlannerNowDivider = ({
  dayStart,
  dayEnd,
  timelineHeight,
  selectedCruiseDay,
}: DayPlannerNowDividerProps) => {
  const {theme} = useAppTheme();
  const {startDate, endDate, adjustedCruiseDayToday} = useCruise();
  const {zones} = useTimeZone();
  const {dayBoundaryHour} = useServerProfile();
  const {getMinutesFromDayStartForNow} = useDayPlanner();
  const metrics = useDayPlannerMetrics();

  const minutelyUpdatingDate = useDateTime('minute');

  const nowLineOffset = useMemo(() => {
    if (!startDate || !endDate) {
      return null;
    }

    if (
      selectedCruiseDay === undefined ||
      adjustedCruiseDayToday === undefined ||
      selectedCruiseDay !== adjustedCruiseDayToday
    ) {
      return null;
    }

    // Elapsed real time since the day started, from the instant "now" is on the sailing (the mapped day off season).
    const {instant} = getApparentNow({now: minutelyUpdatingDate, startDate, endDate, zones, dayBoundaryHour});
    const minutesFromDayStart = getMinutesFromDayStartForNow(dayStart, dayEnd, instant);
    if (minutesFromDayStart === null) {
      return null;
    }

    const offset = (minutesFromDayStart / DAY_PLANNER_CONFIG.MINUTES_PER_ROW) * metrics.rowHeight;
    // A shorter window (overlap view) must not draw the line outside the timeline.
    return offset >= timelineHeight ? null : offset;
  }, [
    timelineHeight,
    minutelyUpdatingDate,
    selectedCruiseDay,
    adjustedCruiseDayToday,
    startDate,
    endDate,
    dayStart,
    dayEnd,
    zones,
    dayBoundaryHour,
    getMinutesFromDayStartForNow,
    metrics,
  ]);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        nowLine: {
          position: 'absolute',
          left: 0,
          right: 0,
          height: 2,
          backgroundColor: theme.colors.error,
          zIndex: 0,
        },
      }),
    [theme.colors.error],
  );

  if (nowLineOffset === null) {
    return null;
  }

  return <View style={[styles.nowLine, {top: nowLineOffset}]} />;
};
