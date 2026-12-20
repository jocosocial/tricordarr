import moment from 'moment-timezone';

import {getTimeZoneLabel} from '#src/Libraries/DateTime';
import {
  addMinutesToWallClock,
  resolveShipWallClock,
  type ShipZones,
  tzAtTime,
  wallClockOfInstant,
} from '#src/Libraries/Time/ShipTime';

/**
 * Time arithmetic of the Day Planner, apart from its layout: where a cruise day starts and ends, the labels of its rows,
 * and how far into it "now" is. A day is not 24 hours long: on the 2027 sailing one is 23 hours and one is 25.
 */

const MS_PER_MINUTE = 60 * 1000;
const MINUTES_PER_DAY = 24 * 60;

/**
 * When a cruise day starts and ends: the day boundary hour on the ship's clocks that calendar day, and the same on the
 * next. Each is placed on the real timeline with `resolveShipWallClock`, so the day is as long as it really is (23 hours
 * when the clocks go forward, 25 when they go back) and every instant belongs to exactly one day.
 *
 * @param startDate Midnight in the port zone on embarkation day.
 * @param cruiseDay The cruise day (1-indexed).
 * @param dayBoundaryHour Hour (0-23, ship time) a day starts, from the server.
 * @param zones The zone table and port zone.
 */
export const getCruiseDayWindow = (
  startDate: Date,
  cruiseDay: number,
  dayBoundaryHour: number,
  zones: ShipZones,
): {dayStart: Date; dayEnd: Date} => {
  const embarkation = wallClockOfInstant(startDate, zones.portTimeZoneID);
  const startWall = addMinutesToWallClock(
    {...embarkation, hours: dayBoundaryHour, minutes: 0},
    (cruiseDay - 1) * MINUTES_PER_DAY,
  );
  return {
    dayStart: resolveShipWallClock(startWall, zones).instant,
    dayEnd: resolveShipWallClock(addMinutesToWallClock(startWall, MINUTES_PER_DAY), zones).instant,
  };
};

/**
 * Minutes of real time from the start of a day to an instant, or null when the instant is outside the day. Elapsed time,
 * not wall clock arithmetic, so a day with a clock change in it is measured right.
 */
export const getMinutesIntoDay = (dayStart: Date, dayEnd: Date, instant: Date): number | null => {
  if (instant.getTime() < dayStart.getTime() || instant.getTime() >= dayEnd.getTime()) {
    return null;
  }
  return (instant.getTime() - dayStart.getTime()) / MS_PER_MINUTE;
};

export type TimeSlotKind = 'hour' | 'halfHour' | 'quarter';

/**
 * One row of the Day Planner's time column.
 */
export interface TimeSlot {
  time: Date;
  /** The text on the hour marks ("1 AM", or "1 AM GMT-5" when the offset is needed) and empty on the other rows. */
  label: string;
  slotType: TimeSlotKind;
  /** The hour alone ("1 AM"), empty on rows that are not hour marks. */
  hourLabel: string;
  /** The ship's offset ("GMT-5") when the label carries it, so it can be drawn on its own line. */
  offsetLabel?: string;
  /** Whether the label carries the offset. */
  hasOffset: boolean;
}

/**
 * The rows of a window, one every `minutesPerRow` minutes of real time from `dayStart`, labelled on the ship's clocks
 * AT EACH ROW (the zone in force at that row, not the day's first zone). An hour mark is a row where the ship's clocks
 * read the top of an hour, so it stays right in a half-hour zone and after a change.
 *
 * An hour label carries the ship's offset (`1 AM GMT-5`) where the clocks differ from the window's first row, or where the
 * same label occurs twice with different offsets (the repeated hour: `1 AM GMT-4` then `1 AM GMT-5`). Otherwise it is
 * the plain hour. An hour the ship skips has no row, and a repeated hour has two.
 *
 * @param dayStart The first row's instant.
 * @param zones The zone table and port zone.
 * @param totalSlots Number of rows.
 * @param minutesPerRow Minutes per row.
 */
export const getTimeSlots = (
  dayStart: Date,
  zones: ShipZones,
  totalSlots: number,
  minutesPerRow: number,
): TimeSlot[] => {
  const rows = Array.from({length: totalSlots}, (_, i) => {
    const time = new Date(dayStart.getTime() + i * minutesPerRow * MS_PER_MINUTE);
    const timeZoneID = tzAtTime(zones.records, zones.portTimeZoneID, time);
    const wall = wallClockOfInstant(time, timeZoneID);
    const offsetMinutes = moment(time).tz(timeZoneID).utcOffset();
    const hour12 = wall.hours % 12 === 0 ? 12 : wall.hours % 12;
    const base = `${hour12} ${wall.hours < 12 ? 'AM' : 'PM'}`;
    return {time, timeZoneID, wall, offsetMinutes, base};
  });
  const startOffset = rows.length > 0 ? rows[0].offsetMinutes : 0;
  // Offsets each hour label is read at, to find a label that two different offsets share.
  const offsetsByLabel = new Map<string, Set<number>>();
  for (const row of rows) {
    if (row.wall.minutes === 0) {
      const offsets = offsetsByLabel.get(row.base) ?? new Set<number>();
      offsets.add(row.offsetMinutes);
      offsetsByLabel.set(row.base, offsets);
    }
  }
  return rows.map(row => {
    const slotType: TimeSlotKind = row.wall.minutes === 0 ? 'hour' : row.wall.minutes === 30 ? 'halfHour' : 'quarter';
    if (slotType !== 'hour') {
      return {time: row.time, label: '', hourLabel: '', slotType, hasOffset: false};
    }
    const hasOffset = row.offsetMinutes !== startOffset || (offsetsByLabel.get(row.base)?.size ?? 0) > 1;
    const offsetLabel = hasOffset ? getTimeZoneLabel(row.timeZoneID, row.time) : undefined;
    const label = offsetLabel ? `${row.base} ${offsetLabel}` : row.base;
    return {time: row.time, label, hourLabel: row.base, offsetLabel, slotType, hasOffset};
  });
};
