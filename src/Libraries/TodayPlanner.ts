import moment from 'moment-timezone';

import {DAY_PLANNER_CONFIG} from '#src/Context/Contexts/DayPlannerContext';
import {calcCruiseDayTime, LATE_DAY_FLIP_HOURS} from '#src/Libraries/DateTime';

const MS_PER_MINUTE = 60 * 1000;
const MS_PER_HOUR = 60 * MS_PER_MINUTE;

/** Hours of the Today planner window before "now". */
export const TODAY_PLANNER_HOURS_BEFORE = 1;
/** Hours of the Today planner window after "now". */
export const TODAY_PLANNER_HOURS_AFTER = 2;
/** Length of the Today planner window. "Now" sits one third of the way down it. */
export const TODAY_PLANNER_WINDOW_HOURS = TODAY_PLANNER_HOURS_BEFORE + TODAY_PLANNER_HOURS_AFTER;
/**
 * Hours the underlying timeline spans. The window starts less than an hour past the timeline's first hour mark, so
 * four hours always cover it.
 */
const TODAY_PLANNER_TIMELINE_HOURS = TODAY_PLANNER_WINDOW_HOURS + 1;

/**
 * Pixel height of the Today planner viewport (the 3-hour window).
 *
 * @param rowHeight Height of one 15-minute row. Defaults to the base size.
 */
export const getTodayPlannerViewportHeight = (rowHeight: number = DAY_PLANNER_CONFIG.ROW_HEIGHT): number =>
  TODAY_PLANNER_WINDOW_HOURS * DAY_PLANNER_CONFIG.SLOTS_PER_HOUR * rowHeight;

/**
 * Pixel position of the "now" line inside the viewport: one third down.
 *
 * @param rowHeight Height of one 15-minute row. Defaults to the base size.
 */
export const getTodayPlannerNowLineOffset = (rowHeight: number = DAY_PLANNER_CONFIG.ROW_HEIGHT): number =>
  getTodayPlannerViewportHeight(rowHeight) / TODAY_PLANNER_WINDOW_HOURS;

/** Pixel height of the Today planner viewport at the base size. */
export const TODAY_PLANNER_VIEWPORT_HEIGHT = getTodayPlannerViewportHeight();

/** Pixel position of the "now" line inside the base size viewport. */
export const TODAY_PLANNER_NOW_LINE_OFFSET = getTodayPlannerNowLineOffset();

export interface TodayPlannerWindow {
  /** First instant visible in the viewport: one hour before now. */
  windowStart: Date;
  /** Instant just past the last visible one: two hours after now. */
  windowEnd: Date;
  /** Top of the timeline that is scrolled under the viewport. On an hour mark in the given zone. */
  timelineStart: Date;
  /** Bottom of that timeline. */
  timelineEnd: Date;
  /** Vertical scroll offset in pixels that puts windowStart at the top of the viewport. */
  scrollOffset: number;
}

/**
 * Compute the sliding 3-hour window of the Today planner around now, and the timeline that backs it.
 * The window itself is absolute elapsed time (now minus 1 hour to now plus 2 hours), so it does not depend on the
 * day flip or on the ship changing zones inside it. The zone only decides where the timeline's top hour mark is, since
 * the Day Planner labels hours from that mark.
 *
 * @param now The current instant.
 * @param timeZoneID The ship's zone at now, used to floor the timeline start to a local hour.
 * @param rowHeight Height of one 15-minute row, for the scroll offset. Defaults to the base size.
 */
export const getTodayPlannerWindow = (
  now: Date,
  timeZoneID: string,
  rowHeight: number = DAY_PLANNER_CONFIG.ROW_HEIGHT,
): TodayPlannerWindow => {
  const windowStart = new Date(now.getTime() - TODAY_PLANNER_HOURS_BEFORE * MS_PER_HOUR);
  const windowEnd = new Date(now.getTime() + TODAY_PLANNER_HOURS_AFTER * MS_PER_HOUR);
  const timelineStart = moment(windowStart).tz(timeZoneID).startOf('hour').toDate();
  const timelineEnd = new Date(timelineStart.getTime() + TODAY_PLANNER_TIMELINE_HOURS * MS_PER_HOUR);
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
   * day of the real cruise week, which is where the Day Planner's data lives.
   */
  apparentNow: Date;
  /** The apparent cruise day (1-indexed). */
  cruiseDay: number;
  /** Start of that cruise day's 24-hour Day Planner window, in the ship's zone. */
  dayStart: Date;
  /** The ship's zone on that day. */
  timeZoneID: string;
}

export interface TodayPlannerNowOptions {
  /** Whether the day flips at LATE_DAY_FLIP_HOURS (true) or at midnight (false). */
  lateDayFlip: boolean;
  /** Port zone, used for the cruise start calendar day and as the zone before any zone change applies. */
  portTimeZoneID: string;
}

/**
 * Map the real current instant onto the cruise week so the Today planner works any week of the year. The cruise day
 * and minutes since the day flip come from calcCruiseDayTime (which maps off-season dates onto the cruise week by
 * weekday). The day's start is built the way the Day Planner page builds it (port zone first, then the ship's zone
 * that day), and the minutes are added to it.
 *
 * @param now The real current instant.
 * @param cruiseStartDate Start of the cruise.
 * @param cruiseEndDate End of the cruise.
 * @param getBoatTzAt The ship's zone at an instant (tzAtTime from useTimeZone).
 * @param options Late day flip and port zone.
 */
export const getTodayPlannerNow = (
  now: Date,
  cruiseStartDate: Date,
  cruiseEndDate: Date,
  getBoatTzAt: (date: Date) => string,
  options: TodayPlannerNowOptions,
): TodayPlannerNow => {
  const {lateDayFlip, portTimeZoneID} = options;
  const {cruiseDay, dayMinutes} = calcCruiseDayTime(now, cruiseStartDate, cruiseEndDate, getBoatTzAt, options);
  const startHour = lateDayFlip ? LATE_DAY_FLIP_HOURS : 0;
  const getDayStart = (timeZoneID: string) =>
    moment(cruiseStartDate)
      .tz(timeZoneID)
      .add(cruiseDay - 1, 'days')
      .startOf('day')
      .add(startHour, 'hours')
      .toDate();
  const timeZoneID = getBoatTzAt(getDayStart(portTimeZoneID));
  const dayStart = getDayStart(timeZoneID);
  return {
    apparentNow: new Date(dayStart.getTime() + dayMinutes * MS_PER_MINUTE),
    cruiseDay,
    dayStart,
    timeZoneID,
  };
};

/**
 * The neighboring cruise day whose items the window needs besides the current one: the previous day when the window
 * starts before the current day's start, the next day when it runs past the current day's end. Null when the window
 * sits inside the current day, or the neighbor is not a day of the cruise.
 *
 * @param window The visible window.
 * @param dayStart Start of the current cruise day.
 * @param cruiseDay The current cruise day (1-indexed).
 * @param cruiseLength Number of days of the cruise.
 */
export const getTodayPlannerNeighborDay = (
  window: Pick<TodayPlannerWindow, 'windowStart' | 'windowEnd'>,
  dayStart: Date,
  cruiseDay: number,
  cruiseLength: number,
): number | null => {
  const dayEndMs = dayStart.getTime() + DAY_PLANNER_CONFIG.TOTAL_HOURS * MS_PER_HOUR;
  let neighbor: number | null = null;
  if (window.windowStart < dayStart) {
    neighbor = cruiseDay - 1;
  } else if (window.windowEnd.getTime() > dayEndMs) {
    neighbor = cruiseDay + 1;
  }
  return neighbor !== null && neighbor >= 1 && neighbor <= cruiseLength ? neighbor : null;
};
