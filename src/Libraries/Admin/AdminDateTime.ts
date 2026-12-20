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
 * Combine a calendar date with hours/minutes into a device-local Date. Not for schedule times: those are ship wall
 * clocks (see `getDisplayUntilContent`).
 */
export const toLocalDateTime = (date: Date, time: {hours: number; minutes: number}): Date => {
  const combined = new Date(date);
  combined.setHours(time.hours, time.minutes, 0, 0);
  return combined;
};

/**
 * Combine a calendar date with hours/minutes into an ISO8601 string for Swiftarr Date fields.
 */
export const combineDateAndTime = (date: Date, time: {hours: number; minutes: number}): string => {
  return toLocalDateTime(date, time).toISOString();
};

/**
 * Split an ISO8601 timestamp into a Date (calendar day) and hours/minutes for form fields.
 */
export const splitIsoDateTime = (iso: string): {date: Date; time: {hours: number; minutes: number}} => {
  const parsed = new Date(iso);
  return {
    date: parsed,
    time: {hours: parsed.getHours(), minutes: parsed.getMinutes()},
  };
};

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
  if (displayUntil) {
    const instant = new Date(displayUntil);
    if (!Number.isNaN(instant.getTime())) {
      const wall = wallClockOfInstant(instant, tzAtTime(zones.records, zones.portTimeZoneID, instant));
      return {
        displayUntilDate: wallClockToPickerDate(wall),
        displayUntilTime: {hours: wall.hours, minutes: wall.minutes},
      };
    }
  }
  const today = wallClockOfInstant(now, tzAtTime(zones.records, zones.portTimeZoneID, now));
  return {displayUntilDate: wallClockToPickerDate(today), displayUntilTime: {hours: 23, minutes: 59}};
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
