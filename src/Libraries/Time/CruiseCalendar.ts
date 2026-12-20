import moment from 'moment-timezone';

import {calcCruiseDayTime} from '#src/Libraries/DateTime';
import {
  addMinutesToWallClock,
  type ShipZones,
  tzAtTime,
  wallClockDayNumber,
  wallClockOfInstant,
} from '#src/Libraries/Time/ShipTime';
import type {CruiseDayData} from '#src/Types';

/**
 * Everything the app knows about where "now" sits in the sailing.
 */
export interface CruiseCalendar {
  /** Midnight in the port zone on the last day of the sailing (embarkation plus length minus one). Exclusive: see T5. */
  endDate: Date;
  /** Cruise day (1-based) of the ship's calendar day now. Outside the sailing it is mapped onto the sailing week. */
  cruiseDayToday: number;
  /** Cruise day (1-based) now, with the day rolling over at the day boundary hour instead of midnight. */
  adjustedCruiseDayToday: number;
  /** Calendar days from the port's embarkation day to the ship's day now: 0 on embarkation day, negative before. */
  cruiseDayIndex: number;
  /** `cruiseDayIndex` with the day rolling over at the day boundary hour. */
  adjustedCruiseDayIndex: number;
  /** `cruiseDayIndex` minus the length of the sailing. Positive once it is over. */
  daysSince: number;
  /** Each day of the sailing. `date` is midnight in the port zone: format it in the port zone, never the device's. */
  cruiseDays: CruiseDayData[];
}

/**
 * Inputs of `getCruiseCalendar`.
 */
export interface CruiseCalendarInput {
  /** The instant "now" is read at. Pass a corrected clock here, not a bare `new Date()`, once there is one. */
  now: Date;
  /** Midnight in the port zone on embarkation day. */
  startDate: Date;
  cruiseLength: number;
  zones: ShipZones;
  /** The hour (0-23, ship time) the adjusted day rolls over. */
  dayBoundaryHour: number;
}

/**
 * The sailing's fixed shape: where it ends and each of its days, as calendar arithmetic in the port zone. It changes only
 * when the cruise settings do, so a caller can hold it while "now" ticks.
 */
export type CruiseSpan = Pick<CruiseCalendar, 'endDate' | 'cruiseDays'>;

/**
 * The end date and the days of the sailing. `startDate` and each day's `date` are midnight in the port zone, and the days
 * after the first are found by calendar arithmetic there (never by adding 24 hours).
 */
export const getCruiseSpan = (startDate: Date, cruiseLength: number, portTimeZoneID: string): CruiseSpan => {
  const portStart = moment.tz(startDate, portTimeZoneID);
  const cruiseDays: CruiseDayData[] = [];
  for (let i = 0; i < cruiseLength; i++) {
    cruiseDays.push({cruiseDay: i + 1, date: portStart.clone().add(i, 'days').toDate()});
  }
  return {
    endDate: portStart
      .clone()
      .add(cruiseLength - 1, 'days')
      .toDate(),
    cruiseDays,
  };
};

/**
 * Where "now" sits in the sailing: the part of `CruiseCalendar` that changes as time passes. Days are counted on the
 * calendar, so a 23 or 25 hour day is one day.
 */
export type CruiseToday = Omit<CruiseCalendar, keyof CruiseSpan>;

/**
 * Today's place in the sailing, all from the ship's zone at `now` and the port calendar. The device zone is not used: a
 * phone set to another zone, or never moved off its home zone, gets the same answer as one on ship time.
 */
export const getCruiseToday = (input: CruiseCalendarInput & {endDate: Date}): CruiseToday => {
  const {now, startDate, endDate, cruiseLength, zones, dayBoundaryHour} = input;
  const {portTimeZoneID} = zones;
  const getBoatTzAt = (date: Date) => tzAtTime(zones.records, portTimeZoneID, date);
  const dayToday = (boundaryHour: number) =>
    calcCruiseDayTime(now, startDate, endDate, getBoatTzAt, {dayBoundaryHour: boundaryHour, portTimeZoneID}).cruiseDay;

  const embarkationDay = wallClockDayNumber(wallClockOfInstant(startDate, portTimeZoneID));
  const shipWallClock = wallClockOfInstant(now, getBoatTzAt(now));
  const dayIndex = (boundaryHour: number) =>
    wallClockDayNumber(addMinutesToWallClock(shipWallClock, -boundaryHour * 60)) - embarkationDay;
  const cruiseDayIndex = dayIndex(0);

  return {
    cruiseDayToday: dayToday(0),
    adjustedCruiseDayToday: dayToday(dayBoundaryHour),
    cruiseDayIndex,
    adjustedCruiseDayIndex: dayIndex(dayBoundaryHour),
    daysSince: cruiseDayIndex - cruiseLength,
  };
};

/**
 * The cruise days and today's place in them: `getCruiseSpan` and `getCruiseToday` together.
 */
export const getCruiseCalendar = (input: CruiseCalendarInput): CruiseCalendar => {
  const span = getCruiseSpan(input.startDate, input.cruiseLength, input.zones.portTimeZoneID);
  return {...span, ...getCruiseToday({...input, endDate: span.endDate})};
};

/**
 * A cruise day's date as `ddd` / `MMM DD` style text, in the port zone the day's calendar date belongs to.
 *
 * @param day A day from `getCruiseCalendar`.
 * @param portTimeZoneID The port zone.
 * @param format A moment format string.
 */
export const formatCruiseDay = (day: CruiseDayData, portTimeZoneID: string, format: string): string =>
  moment(day.date).tz(portTimeZoneID).format(format);
