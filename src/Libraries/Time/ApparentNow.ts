import {calcCruiseDayTime} from '#src/Libraries/DateTime';
import {
  addMinutesToWallClock,
  resolveShipWallClock,
  type ShipZones,
  tzAtTime,
  wallClockDayNumber,
  wallClockOfInstant,
} from '#src/Libraries/Time/ShipTime';

/**
 * Inputs of `getApparentNow`.
 */
export interface ApparentNowOptions {
  /** The real current instant. */
  now: Date;
  /** Midnight in the port zone on embarkation day. */
  startDate: Date;
  /** Midnight in the port zone on the last day of the sailing. Exclusive. */
  endDate: Date;
  zones: ShipZones;
  /** The hour (0-23, ship time) the cruise day rolls over. */
  dayBoundaryHour: number;
  /**
   * A cruise day (1-based) to place the current time of day on, instead of today. For a list showing another day that
   * wants to scroll to "the same time as now".
   */
  cruiseDay?: number;
}

/**
 * The instant to compare schedule items with, and where it sits in the sailing.
 */
export interface ApparentNow {
  /** An instant on the real timeline of the sailing, comparable with item start and end times. */
  instant: Date;
  /** The cruise day (1-based) it is on, rolling over at the day boundary hour. */
  cruiseDay: number;
  /** Minutes since that day started. */
  dayMinutes: number;
  /** The ship's zone at `instant`. */
  timeZoneID: string;
}

/**
 * "Now" for anything that compares with schedule items. During the sailing it is the real instant. At any other time
 * it is the instant on the mapped cruise day (the same weekday, as the apps do all year round so they can be tried
 * out) at which the ship's clocks read the same time of day, so an item at 2 PM Wednesday is "now" at 2 PM on any
 * Wednesday. The mapped wall clock is placed with `resolveShipWallClock`, so a mapped day with a zone change (2027's
 * Tuesday to Thursday) is exact.
 *
 * Every consumer that asks "has it started, is it soon, where is now in this list" should use this one value instead
 * of working it out from minutes into the day, which cannot see a zone change between two instants.
 */
export const getApparentNow = ({
  now,
  startDate,
  endDate,
  zones,
  dayBoundaryHour,
  cruiseDay,
}: ApparentNowOptions): ApparentNow => {
  const {portTimeZoneID} = zones;
  const getBoatTzAt = (date: Date) => tzAtTime(zones.records, portTimeZoneID, date);
  const today = calcCruiseDayTime(now, startDate, endDate, getBoatTzAt, {dayBoundaryHour, portTimeZoneID});
  const nowZone = getBoatTzAt(now);

  const shiftedDay = wallClockDayNumber(addMinutesToWallClock(wallClockOfInstant(now, nowZone), -dayBoundaryHour * 60));
  const startDay = wallClockDayNumber(wallClockOfInstant(startDate, portTimeZoneID));
  const endDay = wallClockDayNumber(wallClockOfInstant(endDate, portTimeZoneID));
  if (cruiseDay === undefined && shiftedDay >= startDay && shiftedDay < endDay) {
    return {instant: now, cruiseDay: today.cruiseDay, dayMinutes: today.dayMinutes, timeZoneID: nowZone};
  }

  const targetDay = cruiseDay ?? today.cruiseDay;
  const dayStartWall = addMinutesToWallClock(
    {...wallClockOfInstant(startDate, portTimeZoneID), hours: dayBoundaryHour, minutes: 0},
    (targetDay - 1) * 24 * 60,
  );
  const resolved = resolveShipWallClock(addMinutesToWallClock(dayStartWall, today.dayMinutes), zones);
  return {
    instant: resolved.instant,
    cruiseDay: targetDay,
    dayMinutes: today.dayMinutes,
    timeZoneID: resolved.timeZoneID,
  };
};
