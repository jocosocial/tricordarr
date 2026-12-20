import moment from 'moment-timezone';

/**
 * Pure ship time arithmetic: no hooks, no React, and no device zone. Everything that depends on the zone table or on
 * "now" takes it as a parameter, so the same code can be exercised against any sailing's table on any day. See
 * docs/Specifications/Ship Time Guiding Principles.md for the vocabulary (`wall`, `inst`, `zoneAt`).
 */

const MS_PER_MINUTE = 60 * 1000;

/**
 * What a clock on the wall reads: a calendar date and a time of day with no zone. Ship time is a wall clock, and the
 * zone it is read in is looked up separately.
 */
export interface WallClock {
  year: number;
  /** 1-12. */
  month: number;
  day: number;
  hours: number;
  minutes: number;
}

/**
 * One row of the zone table: the zone ship time uses from `activeDate` until the next row.
 */
export interface ZoneTableRecord {
  /** ISO8601 instant the zone takes effect. */
  activeDate: string;
  /** IANA zone ID. */
  timeZoneID: string;
}

/**
 * The zone table and the port zone, which together answer "what zone is the ship in at this instant".
 */
export interface ShipZones {
  /** The server's zone table, or undefined when the client does not have it. */
  records?: readonly ZoneTableRecord[];
  /** Zone used before the first row, and whenever there is no table. */
  portTimeZoneID: string;
}

/**
 * The instant a wall clock means on the ship, with the zone it was read in.
 */
export interface ResolvedWallClock {
  instant: Date;
  /** The ship zone in force at `instant`. */
  timeZoneID: string;
  /** The wall clock the ship's clocks read at `instant`. It differs from the input only when the input was skipped. */
  wallClock: WallClock;
  /** Whether the input falls in an hour the ship's clocks skip, so it was moved forward to `wallClock`. */
  skipped: boolean;
  /** In an hour the ship's clocks repeat, which of the two passes `instant` is on. Undefined everywhere else. */
  pass?: 1 | 2;
}

/**
 * The ship's zone ID at an instant: the last row of the table that is in force, or the port zone before the first row
 * and when there is no table.
 * @param records The zone table. Need not be sorted.
 * @param portTimeZoneID Port zone.
 * @param instant The instant to look up.
 */
export const tzAtTime = (
  records: readonly ZoneTableRecord[] | undefined,
  portTimeZoneID: string,
  instant: Date,
): string => {
  const at = instant.getTime();
  let bestTime = -Infinity;
  let best: string | undefined;
  for (const record of records ?? []) {
    const active = Date.parse(record.activeDate);
    if (active <= at && active >= bestTime) {
      bestTime = active;
      best = record.timeZoneID;
    }
  }
  return best ?? portTimeZoneID;
};

/**
 * What the clocks in a zone read at an instant. Never uses the device zone.
 * @param instant The instant.
 * @param timeZoneID IANA zone ID to read it in.
 */
export const wallClockOfInstant = (instant: Date | string | number, timeZoneID: string): WallClock => {
  const m = moment(instant).tz(timeZoneID);
  return {year: m.year(), month: m.month() + 1, day: m.date(), hours: m.hours(), minutes: m.minutes()};
};

const pad = (value: number, width: number = 2) => String(value).padStart(width, '0');

/**
 * A time of day as a 12-hour clock reads it, such as `01:30 AM`. Built from the hours and minutes alone, so no zone has
 * a part in it.
 */
export const formatTimeOfDay = ({hours, minutes}: Pick<WallClock, 'hours' | 'minutes'>): string => {
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${pad(hour12)}:${pad(minutes)} ${hours < 12 ? 'AM' : 'PM'}`;
};

/**
 * A wall clock as the ISO 8601 local date-time Swiftarr accepts with no zone designator, such as
 * `2027-02-24T14:00:00`.
 */
export const formatWallClock = (w: WallClock): string =>
  `${pad(w.year, 4)}-${pad(w.month)}-${pad(w.day)}T${pad(w.hours)}:${pad(w.minutes)}:00`;

const WALL_CLOCK_PATTERN = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d{1,9})?)?$/;

/**
 * Parses an ISO 8601 local date-time with no zone designator. Anything else is undefined: an instant (`Z` or an
 * offset), a date alone, an impossible date such as 2027-02-30, or a time such as 24:00. Seconds are dropped.
 */
export const parseWallClock = (value: string): WallClock | undefined => {
  const match = WALL_CLOCK_PATTERN.exec(value);
  if (!match) {
    return undefined;
  }
  const [year, month, day, hours, minutes] = match.slice(1, 6).map(Number);
  const seconds = match[6] === undefined ? 0 : Number(match[6]);
  if (month < 1 || month > 12 || hours > 23 || minutes > 59 || seconds > 59) {
    return undefined;
  }
  const check = new Date(Date.UTC(year, month - 1, day));
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) {
    return undefined;
  }
  return {year, month, day, hours, minutes};
};

/**
 * The wall clock read as if it were UTC, in milliseconds. UTC has every wall clock and no zone changes, so calendar
 * arithmetic on this number is plain integer math.
 */
const wallClockToUtcMs = (w: WallClock): number => Date.UTC(w.year, w.month - 1, w.day, w.hours, w.minutes);

const utcMsToWallClock = (ms: number): WallClock => {
  const d = new Date(ms);
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
    hours: d.getUTCHours(),
    minutes: d.getUTCMinutes(),
  };
};

/**
 * Moves a wall clock by a number of minutes on the calendar, with no zone involved. This is how an item's end is
 * "the clocks the item starts on" plus its length.
 */
export const addMinutesToWallClock = (w: WallClock, minutes: number): WallClock =>
  utcMsToWallClock(wallClockToUtcMs(w) + minutes * MS_PER_MINUTE);

/**
 * Minutes from wall clock `a` to wall clock `b` on the calendar. Not elapsed time when the clocks change in between.
 */
export const wallClockDiffMinutes = (a: WallClock, b: WallClock): number =>
  Math.round((wallClockToUtcMs(b) - wallClockToUtcMs(a)) / MS_PER_MINUTE);

/**
 * Whether two wall clocks read the same.
 */
export const wallClocksEqual = (a: WallClock, b: WallClock): boolean => wallClockToUtcMs(a) === wallClockToUtcMs(b);

/**
 * The calendar day of a wall clock as a whole number (days since 1970-01-01), for comparing and subtracting dates.
 */
export const wallClockDayNumber = (w: WallClock): number => Math.floor(wallClockToUtcMs(w) / (24 * 60 * MS_PER_MINUTE));

/**
 * Hours the wall clock is moved forward when it falls in an hour the ship's clocks skip. Swiftarr does the same
 * (RFC 5545: 02:30 on the night the clocks go forward becomes 03:30).
 */
const SKIPPED_HOUR_SHIFT_MINUTES = 60;

/**
 * The instant at which `zone` reads `w`, or undefined when it never does (the hour is skipped in that zone).
 */
const instantInZone = (w: WallClock, zone: string): Date | undefined => {
  const m = moment.tz({year: w.year, month: w.month - 1, date: w.day, hour: w.hours, minute: w.minutes}, zone);
  if (!m.isValid()) {
    return undefined;
  }
  const read = wallClockOfInstant(m.toDate(), zone);
  return wallClocksEqual(read, w) ? m.toDate() : undefined;
};

/**
 * Which pass of a repeated hour a wall clock means, when a caller knows more than "the first".
 */
export interface ResolveShipWallClockOptions {
  /**
   * The zone the time was read in before, such as an existing item's `timeZoneID`. It keeps an item on the pass it is
   * on. Ignored when that zone does not read the wall clock.
   */
  preferredTimeZoneID?: string;
  /**
   * The current instant, for a NEW item. Swiftarr takes a repeated wall clock to be the second pass once the first has
   * begun (nobody schedules something for a time that has already started), so between the two readings the second wins.
   */
  now?: Date;
}

/**
 * The reading of a repeated wall clock that applies. `readings` has more than one entry only in a repeated hour, sorted by
 * instant: the first pass wins unless the caller names a zone or `now` is between the passes.
 */
const pickReading = (
  readings: {instant: Date; timeZoneID: string}[],
  {preferredTimeZoneID, now}: ResolveShipWallClockOptions,
) => {
  if (readings.length > 1) {
    const preferred = preferredTimeZoneID && readings.find(reading => reading.timeZoneID === preferredTimeZoneID);
    if (preferred) {
      return preferred;
    }
    if (
      !preferredTimeZoneID &&
      now &&
      readings[0].instant.getTime() <= now.getTime() &&
      now.getTime() < readings[1].instant.getTime()
    ) {
      return readings[1];
    }
  }
  return readings[0];
};

/**
 * The instant a ship wall clock means, and the zone it was read in: `inst(w, zoneAt(inst))`. This is the same choice
 * Swiftarr makes for a wall clock posted with no zone.
 *
 * A zone is a valid reading when it is the ship's zone at the instant where it reads the wall clock. Every zone in the
 * table, and the port zone, is tried and the earliest valid instant wins:
 * - In an hour the ship's clocks repeat, two zones are valid and the first pass wins, unless `options` say the item is
 *   already on the second pass or is new and the first pass has begun.
 * - In an hour the ship's clocks skip, none is valid. The wall clock moves forward an hour (02:30 becomes 03:30) and
 *   is resolved again.
 *
 * @param w The wall clock.
 * @param zones The zone table and port zone.
 * @param options Which pass of a repeated hour, when it is not simply the first.
 */
export const resolveShipWallClock = (
  w: WallClock,
  zones: ShipZones,
  options: ResolveShipWallClockOptions = {},
): ResolvedWallClock => {
  const candidates = Array.from(
    new Set([...(zones.records ?? []).map(record => record.timeZoneID), zones.portTimeZoneID]),
  );
  let current = w;
  // One shift covers a real one-hour gap; the loop only guards against a table that would never resolve.
  for (let attempt = 0; attempt < 24; attempt++) {
    const readings: {instant: Date; timeZoneID: string}[] = [];
    for (const zone of candidates) {
      const instant = instantInZone(current, zone);
      if (instant && tzAtTime(zones.records, zones.portTimeZoneID, instant) === zone) {
        readings.push({instant, timeZoneID: zone});
      }
    }
    if (readings.length > 0) {
      readings.sort((a, b) => a.instant.getTime() - b.instant.getTime());
      const reading = pickReading(readings, options);
      return {
        ...reading,
        wallClock: current,
        skipped: attempt > 0,
        pass: readings.length > 1 ? (reading === readings[0] ? 1 : 2) : undefined,
      };
    }
    current = addMinutesToWallClock(current, SKIPPED_HOUR_SHIFT_MINUTES);
  }
  // Unreachable with a real table. Fall back to the port zone so a caller always gets an answer.
  const fallback = moment.tz(
    {year: w.year, month: w.month - 1, date: w.day, hour: w.hours, minute: w.minutes},
    zones.portTimeZoneID,
  );
  return {instant: fallback.toDate(), timeZoneID: zones.portTimeZoneID, wallClock: w, skipped: false};
};

/**
 * The calendar date react-native-paper-dates is shown for a wall clock date: noon on that date in the device zone.
 *
 * The picker library reads and writes device-local calendar dates, so the device zone is used here ONLY as a carrier
 * for year, month and day. It never decides which instant anything is. It deliberately stays on the JS engine's own
 * local fields, which is what the picker library reads and writes, so the two are self-consistent even when the engine's
 * offset is stale (Android keeps the zone the process started with; the device's real zone is `DeviceTime.ts`'s). This is the one sanctioned device-zone use on
 * the schedule path, and it is why the time of day is 12:00: no device zone has a change at noon that could move the
 * date.
 */
export const wallClockToPickerDate = (w: Pick<WallClock, 'year' | 'month' | 'day'>): Date =>
  new Date(w.year, w.month - 1, w.day, 12);

/**
 * The wall clock a picker date and a time picker value mean. Reads the date's year, month and day in the device zone,
 * the same carrier `wallClockToPickerDate` writes, and takes the time of day from `time` alone.
 */
export const pickerDateToWallClock = (date: Date, time: {hours: number; minutes: number}): WallClock => ({
  year: date.getFullYear(),
  month: date.getMonth() + 1,
  day: date.getDate(),
  hours: time.hours,
  minutes: time.minutes,
});

/**
 * What a date picker and a time picker hold for one moment: a picker date and a time of day, both on the ship's clocks.
 */
export interface ShipPickerValues {
  date: Date;
  time: {hours: number; minutes: number};
}

/**
 * Split a real instant into the date and time the ship's clocks read then, for a date picker and a time picker.
 * Returns undefined when there is no instant or it does not parse.
 *
 * @param instant ISO8601 string or Date of the instant.
 * @param zones The zone table and port zone.
 */
export const instantToPickerValues = (
  instant: Date | string | undefined,
  zones: ShipZones,
): ShipPickerValues | undefined => {
  if (!instant) {
    return undefined;
  }
  const date = new Date(instant);
  if (Number.isNaN(date.getTime())) {
    return undefined;
  }
  const wall = wallClockOfInstant(date, tzAtTime(zones.records, zones.portTimeZoneID, date));
  return {date: wallClockToPickerDate(wall), time: {hours: wall.hours, minutes: wall.minutes}};
};

/**
 * The real instant of a picker date and time of day on the ship's clocks, whatever zone the device is in. For Swiftarr
 * fields that take a real instant and do no ship-time placement of their own, such as a hunt puzzle's `unlockTime`. A
 * time the clocks skip moves forward; a repeated one is its first pass.
 */
export const pickerValuesToInstant = (values: ShipPickerValues, zones: ShipZones): Date =>
  resolveShipWallClock(pickerDateToWallClock(values.date, values.time), zones).instant;

/**
 * A picker date and time of day as the ship wall clock string Swiftarr takes with no zone designator
 * (`2027-02-24T23:59:00`). For fields the server places on the ship's clocks itself, such as an announcement's
 * `displayUntil`.
 */
export const pickerValuesToWallClockString = (values: ShipPickerValues): string =>
  formatWallClock(pickerDateToWallClock(values.date, values.time));

/**
 * The ship's calendar day at `now`, as a picker date, for a form's default.
 */
export const getShipTodayPickerDate = (zones: ShipZones, now: Date): Date =>
  wallClockToPickerDate(wallClockOfInstant(now, tzAtTime(zones.records, zones.portTimeZoneID, now)));
