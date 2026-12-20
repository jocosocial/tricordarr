import moment from 'moment-timezone';

import {getTimeZoneLabel} from '#src/Libraries/DateTime';
import {
  addMinutesToWallClock,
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
 * Also reads a request that was never sent, whose times are wall clock strings, and an older one that was queued
 * before wall clocks were sent, whose times are instants.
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
  original?: {startDate: Date; startTime: {hours: number; minutes: number}; timeZoneID?: string},
): string => {
  const wall = pickerDateToWallClock(values.startDate, values.startTime);
  const unchanged = original && wallClocksEqual(wall, pickerDateToWallClock(original.startDate, original.startTime));
  const resolved = resolveShipWallClock(wall, zones, {
    now,
    preferredTimeZoneID: unchanged ? original.timeZoneID : undefined,
  });
  return `Ship time (${getTimeZoneLabel(resolved.timeZoneID, resolved.instant)})`;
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
 * stops at 23:00.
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
  return {startDate: wallClockToPickerDate(date), startTime: {hours, minutes: 0}};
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
 * The real times of content that has not reached the server, whose start and end are ship wall clocks (or, from before
 * wall clocks were sent, instants). A wall clock is placed the way the server will place it, by `resolveShipWallClock`,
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
  let wall: WallClock;
  let lengthMs: number;
  if (startWall && endWall) {
    wall = startWall;
    lengthMs = wallClockLengthMs(startWall, endWall, resolveShipWallClock(startWall, zones).timeZoneID);
  } else {
    const start = new Date(source.startTime);
    const end = new Date(source.endTime);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      return undefined;
    }
    wall = wallClockOfInstant(start, tzAtTime(zones.records, zones.portTimeZoneID, start));
    lengthMs = end.getTime() - start.getTime();
  }
  const resolved = resolveShipWallClock(wall, zones, {now});
  return {
    startTime: resolved.instant,
    endTime: new Date(resolved.instant.getTime() + lengthMs),
    timeZoneID: resolved.timeZoneID,
  };
};
