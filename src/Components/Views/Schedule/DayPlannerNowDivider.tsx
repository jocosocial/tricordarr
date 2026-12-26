import React, {useMemo} from 'react';
import {StyleSheet, View} from 'react-native';

import {DAY_PLANNER_CONFIG} from '#src/Context/Contexts/DayPlannerContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {useDayPlannerMetrics} from '#src/Hooks/Events/useDayPlannerMetrics';
import {useNowMinutesIntoDay} from '#src/Hooks/Events/useNowMinutesIntoDay';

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
  const metrics = useDayPlannerMetrics();
  const nowMinutes = useNowMinutesIntoDay(dayStart, dayEnd, selectedCruiseDay);

  const offset = nowMinutes === null ? null : (nowMinutes / DAY_PLANNER_CONFIG.MINUTES_PER_ROW) * metrics.rowHeight;
  // A shorter window (overlap view) must not draw the line outside the timeline.
  const nowLineOffset = offset === null || offset >= timelineHeight ? null : offset;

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
