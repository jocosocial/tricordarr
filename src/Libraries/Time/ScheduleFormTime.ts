import moment from 'moment-timezone';

import {getTimeZoneLabel} from '#src/Libraries/DateTime';
import {
  addMinutesToWallClock,
  formatTimeOfDay,
  formatWallClock,
  parseWallClock,
  pickerDateToWallClock,
  resolveShipWallClock,
  type ShipZones,
  tzAtTime,
  type WallClock,
  wallClockOfInstant,
  wallClocksEqual,
  wallClockToPickerDate,
} from '#src/Libraries/Time/ShipTime';

/**
 * The time fields of a schedule form (LFG, personal event): a calendar date picker value, a time of day, and a length.
 * The date is a picker carrier (see `wallClockToPickerDate`), and the date and time together are a ship wall clock.
 */
export interface ScheduleFormTimes {
  startDate: Date;
  startTime: {hours: number; minutes: number};
  /** Minutes, as the form holds it. */
  duration: string;
}

/**
 * The start and end Swiftarr takes for a schedule item: ship wall clocks with no zone designator.
 */
export interface ScheduleContentTimes {
  startTime: string;
  endTime: string;
}

/**
 * A schedule item's times as the server sends them, or as an outbox item holds them.
 */
export interface ScheduleTimesSource {
  /** A real instant (from the server), a ship wall clock (a request that was never sent), or missing. */
  startTime?: string;
  /** The same form as `startTime`. */
  endTime?: string;
  /** The zone `startTime` is shown in. From the server only; looked up when missing. */
  timeZoneID?: string;
}

/**
 * The instant a zone reads a wall clock, the way Swiftarr's calendar does: a wall clock the zone skips moves forward.
 */
const zonedInstant = (w: WallClock, timeZoneID: string): number =>
  moment.tz({year: w.year, month: w.month - 1, date: w.day, hour: w.hours, minute: w.minutes}, timeZoneID).valueOf();

/**
 * The length of an item whose start and end are wall clocks, in milliseconds: both read in the zone the item starts in,
 * which is how Swiftarr takes the length.
 */
const wallClockLengthMs = (start: WallClock, end: WallClock, timeZoneID: string): number =>
  zonedInstant(end, timeZoneID) - zonedInstant(start, timeZoneID);

/** Length of a new schedule item, in minutes, when nothing says otherwise. */
const DEFAULT_DURATION_MINUTES = 30;

/**
 * Form values for the times of an existing schedule item. The wall clock is what the ship's clocks read at the start,
 * in `timeZoneID`: not the device zone, so an edit does not move the item whatever zone the phone is in (#418). The
 * length is real elapsed time between the two instants.
 *
 * Also reads a request that was never sent, whose times are wall clock strings.
 *
 * @param source The item or the content of an unsent request.
 * @param zones The zone table and port zone.
 * @param now Used when the item has no start time.
 */
export const getFormTimesFromSchedule = (
  source: ScheduleTimesSource,
  zones: ShipZones,
  now: Date,
): ScheduleFormTimes => {
  const startWall = source.startTime ? parseWallClock(source.startTime) : undefined;
  let wall: WallClock;
  let duration: number;
  if (startWall) {
    const endWall = source.endTime ? parseWallClock(source.endTime) : undefined;
    wall = startWall;
    duration = endWall
      ? Math.round(wallClockLengthMs(startWall, endWall, resolveShipWallClock(startWall, zones).timeZoneID) / 60000)
      : DEFAULT_DURATION_MINUTES;
  } else {
    const start = source.startTime ? new Date(source.startTime) : now;
    const startInstant = Number.isNaN(start.getTime()) ? now : start;
    const end = source.endTime ? new Date(source.endTime) : undefined;
    wall = wallClockOfInstant(
      startInstant,
      source.timeZoneID ?? tzAtTime(zones.records, zones.portTimeZoneID, startInstant),
    );
    duration =
      end && !Number.isNaN(end.getTime())
        ? Math.round((end.getTime() - startInstant.getTime()) / 60000)
        : DEFAULT_DURATION_MINUTES;
  }
  return {
    startDate: wallClockToPickerDate(wall),
    startTime: {hours: wall.hours, minutes: wall.minutes},
    duration: String(duration),
  };
};

/**
 * What to send for the times of a schedule form: the start wall clock the date and time pickers show, and the end as
 * that plus the length, read on the clocks the item starts on. The server reads both wall clocks in the zone the item
 * starts in, so the item keeps its length even when the ship changes zone during it.
 *
 * The end is the wall clock that zone reads one length after the start. That is the start plus the length on the
 * calendar, except when the zone itself changes its clocks during the item (the port zone's own daylight saving
 * time): there plain addition would change the length by an hour, and the server would save that.
 *
 * @param values The form's date, time and length.
 * @param zones The zone table and port zone, to find the zone the start is read in.
 */
export const getContentTimesFromForm = (values: ScheduleFormTimes, zones: ShipZones): ScheduleContentTimes => {
  const start = pickerDateToWallClock(values.startDate, values.startTime);
  const {timeZoneID} = resolveShipWallClock(start, zones);
  const end = wallClockOfInstant(zonedInstant(start, timeZoneID) + Number(values.duration) * 60000, timeZoneID);
  return {startTime: formatWallClock(start), endTime: formatWallClock(end)};
};

/**
 * The start of a schedule item as an edit form opened with it, and the zone the item reports.
 */
export interface OriginalFormStart {
  startDate: Date;
  startTime: {hours: number; minutes: number};
  timeZoneID?: string;
}

/**
 * The zone to send with an edit's times: the item's own zone while the date and time are as the form opened with them,
 * and none once the user has changed either. The zone only matters in the hour the ship's clocks repeat, where it keeps
 * an untouched item on the pass it is on. A changed time is a new time, which the server places like any other; sending
 * the old zone with it would put it on whichever pass that zone happens to read.
 *
 * @param values The form's date and time.
 * @param original The date and time the form opened with, and the item's `timeZoneID`.
 */
export const getEditTimeZoneID = (
  values: Pick<ScheduleFormTimes, 'startDate' | 'startTime'>,
  original: OriginalFormStart,
): string | undefined =>
  wallClocksEqual(
    pickerDateToWallClock(values.startDate, values.startTime),
    pickerDateToWallClock(original.startDate, original.startTime),
  )
    ? original.timeZoneID
    : undefined;

/**
 * The label shown under the time picker: the ship's UTC offset at the wall clock the form holds, such as
 * `Ship time (GMT-4)`. It follows the date and time, since the ship's zone changes during the sailing.
 *
 * In the hour the ship's clocks repeat it follows the pass the server will use: a new item is on the second pass once
 * the first has begun (`now` is between the two), and an existing one stays on the pass it is on (`original`) for as long
 * as the wall clock is unchanged.
 *
 * @param values The form's date and time.
 * @param zones The zone table and port zone.
 * @param now The current instant (the corrected clock).
 * @param original For an edit, the wall clock the form opened with and the zone the item reports (`timeZoneID`).
 */
export const getShipTimeLabel = (
  values: Pick<ScheduleFormTimes, 'startDate' | 'startTime'>,
  zones: ShipZones,
  now: Date,
  original?: OriginalFormStart,
): string => {
  const wall = pickerDateToWallClock(values.startDate, values.startTime);
  const resolved = resolveShipWallClock(wall, zones, {
    now,
    preferredTimeZoneID: original && getEditTimeZoneID(values, original),
  });
  return `Ship time (${getTimeZoneLabel(resolved.timeZoneID, resolved.instant)})`;
};

/**
 * What to tell the user when the form's date and time fall in an hour the ship's clocks skip or repeat, and undefined at
 * every other time. The app does not offer a choice (see issue #713): it says what the server will do with the time.
 * A skipped time is moved forward, and a repeated one is the pass `getShipTimeLabel` names.
 *
 * @param values The form's date and time.
 * @param zones The zone table and port zone.
 * @param now The current instant (the corrected clock).
 * @param original For an edit, the wall clock the form opened with and the zone the item reports (`timeZoneID`).
 */
export const getShipTimeNotice = (
  values: Pick<ScheduleFormTimes, 'startDate' | 'startTime'>,
  zones: ShipZones,
  now: Date,
  original?: OriginalFormStart,
): string | undefined => {
  const wall = pickerDateToWallClock(values.startDate, values.startTime);
  const resolved = resolveShipWallClock(wall, zones, {
    now,
    preferredTimeZoneID: original && getEditTimeZoneID(values, original),
  });
  const offset = getTimeZoneLabel(resolved.timeZoneID, resolved.instant);
  if (resolved.skipped) {
    return (
      `The ship's clocks go forward that night, so ${formatTimeOfDay(wall)} doesn't happen. ` +
      `This will be saved as ${formatTimeOfDay(resolved.wallClock)} (${offset}).`
    );
  }
  if (resolved.pass !== undefined) {
    return (
      `The ship's clocks go back that night, so ${formatTimeOfDay(wall)} happens twice. ` +
      `This will be the ${resolved.pass === 1 ? 'first' : 'second'} one (${offset}).`
    );
  }
  return undefined;
};

/**
 * Inputs of `getDefaultFormTimes`.
 */
export interface DefaultScheduleFormTimeOptions {
  /** The real current instant. */
  now: Date;
  zones: ShipZones;
  /** Midnight in the port zone on embarkation day. */
  cruiseStartDate: Date;
  cruiseLength: number;
  /** The 1-based cruise day to start on, when the screen was opened for one. */
  cruiseDay?: number;
  /** The 1-based cruise day of the ship's calendar day now, from `calcCruiseDayTime` with no day boundary. */
  cruiseDayToday: number;
}

/**
 * Default date and time for a new schedule item: the ship's hour now plus one, on the cruise day asked for or the
 * ship's calendar day today. The hour never reads 24 (the old default showed "12:00 AM" while the date still said
 * today): with no day asked for it rolls to 00:00 of the next day when that is still in the sailing, and otherwise it
 * stops at 23:00. An hour the ship's clocks skip is never offered: at 1:15 AM on the night they go forward the next
 * hour is 3:00, not 2:00.
 */
export const getDefaultFormTimes = ({
  now,
  zones,
  cruiseStartDate,
  cruiseLength,
  cruiseDay,
  cruiseDayToday,
}: DefaultScheduleFormTimeOptions): Pick<ScheduleFormTimes, 'startDate' | 'startTime'> => {
  const embarkation = wallClockOfInstant(cruiseStartDate, zones.portTimeZoneID);
  let day = cruiseDay ?? cruiseDayToday;
  let hours = wallClockOfInstant(now, tzAtTime(zones.records, zones.portTimeZoneID, now)).hours + 1;
  if (hours > 23) {
    if (cruiseDay === undefined && day + 1 <= cruiseLength) {
      day += 1;
      hours = 0;
    } else {
      hours = 23;
    }
  }
  const date = addMinutesToWallClock({...embarkation, hours: 0, minutes: 0}, (day - 1) * 24 * 60);
  const {wallClock} = resolveShipWallClock({...date, hours, minutes: 0}, zones);
  return {
    startDate: wallClockToPickerDate(wallClock),
    startTime: {hours: wallClock.hours, minutes: wallClock.minutes},
  };
};

/**
 * A schedule item's start and end as real instants, with the zone the start is shown in.
 */
export interface ResolvedScheduleTimes {
  startTime: Date;
  /** The start plus the item's length, shown in `timeZoneID` like the start. */
  endTime: Date;
  timeZoneID: string;
}

/**
 * The real times of content that has not reached the server, whose start and end are ship wall clocks. A wall clock is placed the way the server will place it, by `resolveShipWallClock`,
 * and the end is the start plus the length. Undefined when the times cannot be read.
 *
 * @param source The unsent content.
 * @param zones The zone table and port zone.
 * @param now The current instant: a wall clock in the hour the ship's clocks repeat is the second pass once the first has
 * begun, as the server will read it.
 */
export const resolveScheduleTimes = (
  source: Required<Pick<ScheduleTimesSource, 'startTime' | 'endTime'>>,
  zones: ShipZones,
  now: Date,
): ResolvedScheduleTimes | undefined => {
  const startWall = parseWallClock(source.startTime);
  const endWall = parseWallClock(source.endTime);
  if (!startWall || !endWall) {
    return undefined;
  }
  const lengthMs = wallClockLengthMs(startWall, endWall, resolveShipWallClock(startWall, zones).timeZoneID);
  const resolved = resolveShipWallClock(startWall, zones, {now});
  return {
    startTime: resolved.instant,
    endTime: new Date(resolved.instant.getTime() + lengthMs),
    timeZoneID: resolved.timeZoneID,
  };
};
