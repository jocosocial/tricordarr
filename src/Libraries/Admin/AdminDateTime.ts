import {
  formatWallClock,
  pickerDateToWallClock,
  resolveShipWallClock,
  type ShipZones,
  tzAtTime,
  wallClockOfInstant,
  wallClockToPickerDate,
} from '#src/Libraries/Time/ShipTime';

/**
 * A picker date and a time of day, both on the ship's clocks.
 */
export interface ShipDateTimeFormValues {
  date: Date;
  time: {hours: number; minutes: number};
}

/**
 * Split a real instant into the date and time the ship's clocks read then, for a date picker and a time picker.
 * Returns undefined when there is no instant or it does not parse.
 *
 * @param iso ISO8601 instant from the server.
 * @param zones The zone table and port zone.
 */
export const getShipDateTimeFormValues = (
  iso: string | undefined,
  zones: ShipZones,
): ShipDateTimeFormValues | undefined => {
  if (!iso) {
    return undefined;
  }
  const instant = new Date(iso);
  if (Number.isNaN(instant.getTime())) {
    return undefined;
  }
  const wall = wallClockOfInstant(instant, tzAtTime(zones.records, zones.portTimeZoneID, instant));
  return {date: wallClockToPickerDate(wall), time: {hours: wall.hours, minutes: wall.minutes}};
};

/**
 * The ship's calendar day at `now`, as a picker date, for a form's default.
 */
export const getShipTodayPickerDate = (zones: ShipZones, now: Date): Date =>
  wallClockToPickerDate(wallClockOfInstant(now, tzAtTime(zones.records, zones.portTimeZoneID, now)));

/**
 * The real instant of a date and time on the ship's clocks, as an ISO8601 string. For Swiftarr fields that take a real
 * instant and do no ship-time placement of their own, such as a hunt puzzle's `unlockTime`. A time the clocks skip
 * moves forward; a repeated one is its first pass.
 */
export const getShipInstantISO = (values: ShipDateTimeFormValues, zones: ShipZones): string =>
  resolveShipWallClock(pickerDateToWallClock(values.date, values.time), zones).instant.toISOString();

/**
 * What the announcement form holds for "display until": a picker date, a time of day, both ship wall clock.
 */
export interface DisplayUntilFormValues {
  displayUntilDate: Date;
  displayUntilTime: {hours: number; minutes: number};
}

/**
 * Form values for an announcement's display-until time. An existing one is shown as the wall clock the ship's clocks
 * read at that instant, in the zone in force at that instant, so editing it and saving it unchanged sends back the
 * same time. A new one defaults to 23:59 on the ship's calendar day now.
 *
 * @param displayUntil The announcement's `displayUntil` (a real instant), or undefined for a new announcement.
 * @param zones The zone table and port zone.
 * @param now The current instant, for the default.
 */
export const getDisplayUntilFormValues = (
  displayUntil: string | undefined,
  zones: ShipZones,
  now: Date,
): DisplayUntilFormValues => {
  const existing = getShipDateTimeFormValues(displayUntil, zones);
  if (existing) {
    return {displayUntilDate: existing.date, displayUntilTime: existing.time};
  }
  return {displayUntilDate: getShipTodayPickerDate(zones, now), displayUntilTime: {hours: 23, minutes: 59}};
};

/**
 * What to send as an announcement's `displayUntil`: the ship wall clock the form shows, with no zone, which the server
 * places on the ship's clocks that day.
 */
export const getDisplayUntilContent = (values: DisplayUntilFormValues): string =>
  formatWallClock(pickerDateToWallClock(values.displayUntilDate, values.displayUntilTime));

/**
 * Whether the display-until wall clock on the form is still ahead of `now`, placing it on the ship's clocks.
 */
export const isDisplayUntilInTheFuture = (
  date: Date | undefined,
  time: {hours: number; minutes: number} | undefined,
  zones: ShipZones,
  now: Date,
): boolean => {
  if (!date || !time) {
    return true;
  }
  return resolveShipWallClock(pickerDateToWallClock(date, time), zones).instant.getTime() > now.getTime();
};
