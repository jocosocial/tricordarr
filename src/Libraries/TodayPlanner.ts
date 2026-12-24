import moment from 'moment-timezone';

import {DAY_PLANNER_CONFIG} from '#src/Context/Contexts/DayPlannerContext';
import {getApparentNow} from '#src/Libraries/Time/ApparentNow';
import {getCruiseDayWindow} from '#src/Libraries/Time/DayPlannerTime';
import {type ShipZones, tzAtTime} from '#src/Libraries/Time/ShipTime';

const MS_PER_MINUTE = 60 * 1000;
const MS_PER_HOUR = 60 * MS_PER_MINUTE;

/** Hours of the Today planner window before "now". */
export const TODAY_PLANNER_HOURS_BEFORE = 1;
/** Hours of the Today planner window after "now". */
export const TODAY_PLANNER_HOURS_AFTER = 2;
/** The same on a tablet, which has the height for more of the afternoon. */
export const TODAY_PLANNER_TABLET_HOURS_AFTER = 4;
/**
 * Pixel height of the Today planner viewport.
 *
 * @param rowHeight Height of one 15-minute row. Defaults to the base size.
 * @param hoursAfter Hours the window shows after now.
 */
export const getTodayPlannerViewportHeight = (
  rowHeight: number = DAY_PLANNER_CONFIG.ROW_HEIGHT,
  hoursAfter: number = TODAY_PLANNER_HOURS_AFTER,
): number => (TODAY_PLANNER_HOURS_BEFORE + hoursAfter) * DAY_PLANNER_CONFIG.SLOTS_PER_HOUR * rowHeight;

/**
 * Pixel position of the "now" line inside the viewport: the hour before now is above it.
 *
 * @param rowHeight Height of one 15-minute row. Defaults to the base size.
 */
export const getTodayPlannerNowLineOffset = (rowHeight: number = DAY_PLANNER_CONFIG.ROW_HEIGHT): number =>
  TODAY_PLANNER_HOURS_BEFORE * DAY_PLANNER_CONFIG.SLOTS_PER_HOUR * rowHeight;

/** Pixel height of the Today planner viewport at the base size. */
export const TODAY_PLANNER_VIEWPORT_HEIGHT = getTodayPlannerViewportHeight();

/** Pixel position of the "now" line inside the base size viewport. */
export const TODAY_PLANNER_NOW_LINE_OFFSET = getTodayPlannerNowLineOffset();

export interface TodayPlannerWindow {
  /** First instant visible in the viewport: one hour before now. */
  windowStart: Date;
  /** Instant just past the last visible one. */
  windowEnd: Date;
  /** Top of the timeline that is scrolled under the viewport. On an hour mark in the given zone. */
  timelineStart: Date;
  /** Bottom of that timeline. */
  timelineEnd: Date;
  /** Vertical scroll offset in pixels that puts windowStart at the top of the viewport. */
  scrollOffset: number;
}

/**
 * Compute the sliding window of the Today planner around now, and the timeline that backs it.
 * The window itself is absolute elapsed time (now minus 1 hour to now plus `hoursAfter`), so it does not depend on the
 * day flip or on the ship changing zones inside it. The zone only decides where the timeline's top hour mark is, since
 * the Day Planner labels hours from that mark.
 *
 * @param now The current instant.
 * @param timeZoneID The ship's zone at now, used to floor the timeline start to a local hour.
 * @param rowHeight Height of one 15-minute row, for the scroll offset. Defaults to the base size.
 * @param hoursAfter Hours the window shows after now.
 */
export const getTodayPlannerWindow = (
  now: Date,
  timeZoneID: string,
  rowHeight: number = DAY_PLANNER_CONFIG.ROW_HEIGHT,
  hoursAfter: number = TODAY_PLANNER_HOURS_AFTER,
): TodayPlannerWindow => {
  const windowStart = new Date(now.getTime() - TODAY_PLANNER_HOURS_BEFORE * MS_PER_HOUR);
  const windowEnd = new Date(now.getTime() + hoursAfter * MS_PER_HOUR);
  const timelineStart = moment(windowStart).tz(timeZoneID).startOf('hour').toDate();
  // The window starts less than an hour past the timeline's first hour mark, so one more hour always covers it.
  const timelineHours = TODAY_PLANNER_HOURS_BEFORE + hoursAfter + 1;
  const timelineEnd = new Date(timelineStart.getTime() + timelineHours * MS_PER_HOUR);
  const minutesIntoTimeline = (windowStart.getTime() - timelineStart.getTime()) / MS_PER_MINUTE;
  const scrollOffset = (minutesIntoTimeline / DAY_PLANNER_CONFIG.MINUTES_PER_ROW) * rowHeight;
  return {windowStart, windowEnd, timelineStart, timelineEnd, scrollOffset};
};

/**
 * Whether an item's time range overlaps the visible window.
 */
export const isInTodayPlannerWindow = (
  item: {startTime: Date; endTime: Date},
  window: Pick<TodayPlannerWindow, 'windowStart' | 'windowEnd'>,
): boolean => item.endTime > window.windowStart && item.startTime < window.windowEnd;

export interface TodayPlannerNow {
  /**
   * The instant on the cruise's real calendar that corresponds to the current time of day on the apparent cruise day.
   * During the cruise this is the current instant. Off season it is the same wall-clock time on the matching
   * day of the real cruise week (see `getApparentNow`), which is where the Day Planner's data lives.
   */
  apparentNow: Date;
  /** The apparent cruise day (1-indexed). */
  cruiseDay: number;
  /** Start of that cruise day's Day Planner window: the day boundary hour on the ship's clocks that day. */
  dayStart: Date;
  /** End of that window: the next day's start. The day is 23 or 25 hours long when the clocks change in it. */
  dayEnd: Date;
  /** The ship's zone on that day. */
  timeZoneID: string;
}

export interface TodayPlannerNowOptions {
  /** The hour (0-23, ship time) the day flips, from the server. 0 is midnight. */
  dayBoundaryHour: number;
}

/**
 * Map the real current instant onto the cruise week so the Today planner works any week of the year. The cruise day
 * and the apparent instant come from `getApparentNow`, which is the real instant during the sailing (so the repeated
 * hour reads right) and the same ship wall clock on the mapped day otherwise. The day's start and end are the Day
 * Planner page's (`getCruiseDayWindow`).
 *
 * @param now The real current instant.
 * @param cruiseStartDate Start of the cruise.
 * @param cruiseEndDate End of the cruise.
 * @param zones The zone table and port zone.
 * @param options Day boundary hour.
 */
export const getTodayPlannerNow = (
  now: Date,
  cruiseStartDate: Date,
  cruiseEndDate: Date,
  zones: ShipZones,
  options: TodayPlannerNowOptions,
): TodayPlannerNow => {
  const {dayBoundaryHour} = options;
  const {portTimeZoneID} = zones;
  const getBoatTzAt = (date: Date) => tzAtTime(zones.records, portTimeZoneID, date);
  const {instant, cruiseDay} = getApparentNow({
    now,
    startDate: cruiseStartDate,
    endDate: cruiseEndDate,
    zones,
    dayBoundaryHour,
  });
  const {dayStart, dayEnd} = getCruiseDayWindow(cruiseStartDate, cruiseDay, dayBoundaryHour, zones);
  return {
    apparentNow: instant,
    cruiseDay,
    dayStart,
    dayEnd,
    timeZoneID: getBoatTzAt(dayStart),
  };
};

/**
 * The neighboring cruise day whose items the window needs besides the current one: the previous day when the window
 * starts before the current day's start, the next day when it runs past the current day's end. Null when the window
 * sits inside the current day, or the neighbor is not a day of the cruise.
 *
 * @param window The visible window.
 * @param dayStart Start of the current cruise day.
 * @param dayEnd End of the current cruise day.
 * @param cruiseDay The current cruise day (1-indexed).
 * @param cruiseLength Number of days of the cruise.
 */
export const getTodayPlannerNeighborDay = (
  window: Pick<TodayPlannerWindow, 'windowStart' | 'windowEnd'>,
  dayStart: Date,
  dayEnd: Date,
  cruiseDay: number,
  cruiseLength: number,
): number | null => {
  const dayEndMs = dayEnd.getTime();
  let neighbor: number | null = null;
  if (window.windowStart < dayStart) {
    neighbor = cruiseDay - 1;
  } else if (window.windowEnd.getTime() > dayEndMs) {
    neighbor = cruiseDay + 1;
  }
  return neighbor !== null && neighbor >= 1 && neighbor <= cruiseLength ? neighbor : null;
};
