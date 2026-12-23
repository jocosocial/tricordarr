import {
  addDays,
  addHours,
  addMinutes,
  addSeconds,
  differenceInMilliseconds,
  startOfDay,
  startOfHour,
  startOfMinute,
  startOfSecond,
} from 'date-fns';
import TimeAgo from 'javascript-time-ago';
import en from 'javascript-time-ago/locale/en';
import moment from 'moment-timezone';
import pluralize from 'pluralize';
import {useEffect, useRef, useState} from 'react';
import {AppState} from 'react-native';

import {TimeZoneLabelMode} from '#src/Enums/TimeZoneLabelMode';
import {clockSkewStore, getCorrectedNow} from '#src/Libraries/Time/ClockSkew';
import type {CruiseDayTime} from '#src/Types';

// https://github.com/catamphetamine/javascript-time-ago/issues/9
// Used to be in App.tsx then I moved here so that tests would work.
TimeAgo.addDefaultLocale(en);

const thresholdMap = {
  second: {
    start: startOfSecond,
    add: addSeconds,
  },
  minute: {
    start: startOfMinute,
    add: addMinutes,
  },
  hour: {
    start: startOfHour,
    add: addHours,
  },
  day: {
    start: startOfDay,
    add: addDays,
  },
};

function msUntilNext(threshold: keyof typeof thresholdMap) {
  const {start, add} = thresholdMap[threshold];
  const date = getCorrectedNow();
  return differenceInMilliseconds(add(start(date), 1), date);
}

function startOfThreshold(threshold: keyof typeof thresholdMap) {
  if (!threshold) {
    return getCorrectedNow();
  } else {
    return thresholdMap[threshold].start(getCorrectedNow());
  }
}

/**
 * This was lifted directly from the internet.
 * https://dev.to/dcwither/tracking-time-with-react-hooks-4b8b
 *
 * Make a date object that react-ifys itself and makes it available as a hook. It is the app's "now" for the schedule:
 * the device clock corrected by the measured clock skew (see `Libraries/Time/ClockSkew`), and it re-reads when that
 * correction changes. The thresholds floor in the device zone, so 'hour' and 'day' are off by up to half an hour in a
 * half-hour zone; anything that needs the ship's hour or day should use 'minute' and work it out in the ship zone.
 *
 * An AppState listener forces an immediate refresh when the app returns to foreground.
 * On iOS/Android, setTimeout callbacks are suspended while the app is backgrounded or
 * the device is asleep, so the recursive timer alone can miss hour boundaries (e.g. the
 * 3 AM day boundary rollover). See https://github.com/jocosocial/tricordarr/issues/282
 */
export default function useDateTime(threshold: keyof typeof thresholdMap) {
  const [date, setDate] = useState(startOfThreshold(threshold));
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    if (threshold) {
      function scheduleNext() {
        clearTimeout(timer.current);
        timer.current = setTimeout(() => {
          scheduleNext();
        }, msUntilNext(threshold));

        setDate(startOfThreshold(threshold));
      }

      scheduleNext();

      // A newly measured clock skew changes what "now" is, so read it again straight away.
      const unsubscribeSkew = clockSkewStore.subscribe(scheduleNext);

      // When the app returns from background/sleep, setTimeout callbacks may
      // have been suspended. Force an immediate refresh so the UI catches up.
      const subscription = AppState.addEventListener('change', state => {
        if (state === 'active') {
          scheduleNext();
        }
      });

      return () => {
        clearTimeout(timer.current);
        unsubscribeSkew();
        subscription.remove();
      };
    }
  }, [threshold]);

  return date;
}

/**
 * The hour (ship time) a cruise day starts and ends when the server has not said: the day runs 03:00 to 03:00 so
 * people who stay up late still see the previous day's schedule. Swiftarr's own default, and the value used against a
 * server that predates `ClientSettingsData.dayBoundaryHour`.
 */
export const DEFAULT_DAY_BOUNDARY_HOUR = 3;

/**
 * The day boundary hour to use for what a server reported: the hour when it is a whole number 0-23, otherwise
 * DEFAULT_DAY_BOUNDARY_HOUR (a server that does not send it, or sends nonsense).
 * @param hour `ClientSettingsData.dayBoundaryHour`, if any.
 */
export const getDayBoundaryHour = (hour?: number | null): number =>
  typeof hour === 'number' && Number.isInteger(hour) && hour >= 0 && hour <= 23 ? hour : DEFAULT_DAY_BOUNDARY_HOUR;

const MS_PER_MINUTE = 60 * 1000;
const MS_PER_HOUR = 60 * MS_PER_MINUTE;
const MS_PER_DAY = 24 * MS_PER_HOUR;

/**
 * Options for calcCruiseDayTime.
 */
export interface CruiseDayTimeOptions {
  /** The hour (0-23, ship time) the day rolls over, from the server. 0 is midnight to midnight. */
  dayBoundaryHour: number;
  /** Port time zone. Used for the cruise start calendar day, and as the zone when no getBoatTzAt is given. */
  portTimeZoneID: string;
}

/**
 * Wall-clock calendar math for an instant in a zone. The wall clock is read as if it were UTC, so
 * that shifting it (back to the day boundary) and splitting it into a calendar day and minutes is plain
 * integer math that DST and zone changes cannot skew.
 * @returns Whole days since the epoch of the wall-clock date, and minutes into that wall-clock day.
 */
const getWallClockDay = (instant: Date, timeZoneID: string, shiftHours: number) => {
  const m = moment(instant).tz(timeZoneID);
  const wallMs = Date.UTC(m.year(), m.month(), m.date(), m.hours(), m.minutes()) - shiftHours * MS_PER_HOUR;
  const dayNumber = Math.floor(wallMs / MS_PER_DAY);
  return {dayNumber, dayMinutes: Math.round((wallMs - dayNumber * MS_PER_DAY) / MS_PER_MINUTE)};
};

/**
 * Calculate the cruise day and day-minutes for a given date/time.
 *
 * The instant is read in the ship's zone at that instant (getBoatTzAt), or the port zone when no
 * function is given. The day boundary then moves the wall clock back dayBoundaryHour hours as a
 * calendar shift, so the result is 0..1439 minutes since the local boundary hour and does not depend on
 * DST or zone changes in between.
 *
 * Within the cruise (the shifted local date is on or after the port calendar day of cruiseStartDate
 * and before that of cruiseEndDate) cruiseDay is the calendar-date difference + 1. Outside it the
 * date maps onto the cruise week by weekday ("virtual" cruise day, all year round), mirroring
 * Swiftarr's Settings.getDateInCruiseWeek. So 01:00 on embarkation morning before the boundary hour is
 * still the previous day, and maps to day 7.
 *
 * @param dateValue The date/time to compute cruise day for
 * @param cruiseStartDate The start date of the cruise (midnight in the port zone)
 * @param cruiseEndDate The end date of the cruise
 * @param getBoatTzAt Optional function to get boat timezone at a given time (e.g., tzAtTime from useTimeZone)
 * @param options Day boundary hour and port zone
 * @returns CruiseDayTime with cruiseDay (1-indexed) and dayMinutes (minutes since the local day start)
 */
export const calcCruiseDayTime: (
  dateValue: Date,
  cruiseStartDate: Date,
  cruiseEndDate: Date,
  getBoatTzAt: ((date: Date) => string) | undefined,
  options: CruiseDayTimeOptions,
) => CruiseDayTime = (dateValue, cruiseStartDate, cruiseEndDate, getBoatTzAt, options) => {
  const {dayBoundaryHour, portTimeZoneID} = options;
  const boatTz = getBoatTzAt ? getBoatTzAt(dateValue) : portTimeZoneID;
  const {dayNumber, dayMinutes} = getWallClockDay(dateValue, boatTz, dayBoundaryHour);
  const startDayNumber = getWallClockDay(cruiseStartDate, portTimeZoneID, 0).dayNumber;
  const endDayNumber = getWallClockDay(cruiseEndDate, portTimeZoneID, 0).dayNumber;

  let cruiseDay: number;
  if (dayNumber >= startDayNumber && dayNumber < endDayNumber) {
    cruiseDay = dayNumber - startDayNumber + 1;
  } else {
    // 1970-01-01 (day number 0) was a Thursday, but both weekdays come from the same mapping so only the difference matters.
    const weekday = (dayNumber + 4) % 7;
    const startWeekday = (startDayNumber + 4) % 7;
    cruiseDay = ((((weekday - startWeekday) % 7) + 7) % 7) + 1;
  }
  return {cruiseDay, dayMinutes};
};

/**
 * Returns a timezone suffix for an instant: GMT offset, localized abbreviation, or empty.
 * Offset and abbreviation are computed at `instant` so DST matches the event, not "now".
 * @param timeZoneID IANA timezone ID (such as "America/New_York").
 * @param instant ISO time string or Date of the event.
 * @param mode How to format the label. Defaults to GMT offset.
 */
export const getTimeZoneLabel = (
  timeZoneID: string,
  instant: string | Date,
  mode: TimeZoneLabelMode = TimeZoneLabelMode.offset,
): string => {
  const resolvedMode = mode ?? TimeZoneLabelMode.offset;
  if (resolvedMode === TimeZoneLabelMode.hidden) {
    return '';
  }
  const zoned = moment(instant).tz(timeZoneID);
  if (resolvedMode === TimeZoneLabelMode.abbreviation) {
    return zoned.format('z') || zoned.zoneAbbr();
  }
  const minutes = zoned.utcOffset();
  const sign = minutes >= 0 ? '+' : '-';
  const abs = Math.abs(minutes);
  const hours = Math.floor(abs / 60);
  const remainder = abs % 60;
  if (remainder === 0) {
    return `GMT${sign}${hours}`;
  }
  return `GMT${sign}${hours}:${String(remainder).padStart(2, '0')}`;
};

/**
 * Append a timezone label to a formatted time string, omitting the trailing space when hidden.
 */
const withTimeZoneLabel = (formattedTime: string, timeZoneID: string, instant: string, mode: TimeZoneLabelMode) => {
  const label = getTimeZoneLabel(timeZoneID, instant, mode);
  return label ? `${formattedTime} ${label}` : formattedTime;
};

/**
 * When something ends, for a compact card that already sits under its start time ("1:00 PM"). The clock is the one in
 * force when the item STARTS, like every time an item shows (see Ship Time), and the weekday is added when it ends on a
 * different ship day than it started, so an event that runs past midnight is not read as ending the same evening.
 * Empty when either time or the zone is missing.
 * @param startTimeStr Start ISO string.
 * @param endTimeStr End ISO string.
 * @param timeZoneID IANA timezone ID of the item at its start.
 */
export const getEndTimeLabel = (startTimeStr?: string, endTimeStr?: string, timeZoneID?: string) => {
  if (!startTimeStr || !endTimeStr || !timeZoneID) {
    return '';
  }
  const start = moment(startTimeStr).tz(timeZoneID);
  const end = moment(endTimeStr).tz(timeZoneID);
  return end.format(end.isSame(start, 'day') ? 'h:mm A' : 'ddd h:mm A');
};

/**
 * Returns a formatted string with the time and time zone.
 * @param dateTimeStr ISO time string.
 * @param timeZoneID The common ID string of a timezone (such as "America/New_York")
 * @param includeDay When false, omits the day of week (e.g. "Monday") for single-day views.
 * @param labelMode How to show the timezone (offset, abbreviation, or hidden).
 */
export const getTimeMarker = (
  dateTimeStr: string,
  timeZoneID: string,
  includeDay: boolean = true,
  labelMode: TimeZoneLabelMode = TimeZoneLabelMode.offset,
) => {
  const format = includeDay ? 'dddd hh:mm A' : 'hh:mm A';
  const formattedTime = getBoatTimeMoment(dateTimeStr, timeZoneID).format(format);
  return withTimeZoneLabel(formattedTime, timeZoneID, dateTimeStr, labelMode);
};

/**
 * Generate an arbitrary time marker for a given moment (date + timezone). This is used
 * to determine whether to show a spacer between two events in a list.
 * @param dateTimeStr String of the Date.
 * @param timeZoneID String of the Time Zone ID.
 * @param includeDay When false, omits the day of week (e.g. "Monday") for single-day views.
 */
export const getDayMarker = (dateTimeStr?: string, timeZoneID?: string, includeDay: boolean = true) => {
  if (!dateTimeStr || !timeZoneID) {
    return;
  }
  const format = includeDay ? 'dddd MMM Do' : 'MMM Do';
  return getBoatTimeMoment(dateTimeStr, timeZoneID).format(format);
};

/**
 * Label for a day divider in a message or post list, such as "Tuesday Feb 23rd".
 * @param adjustedMoment A moment already shifted by the day boundary hour (see TimeProvider.getAdjustedMoment).
 */
export const getDayDividerLabel = (adjustedMoment: moment.Moment) => adjustedMoment.format('dddd MMM Do');

/**
 * Returns a formatted string of the start and end times of an event, factoring in the apparent time zone.
 * In the event we cannot form a formatted string then we return empty string so that clients can
 * do a False-y check on whether to render something or not.
 * @param startTimeStr Start ISO string.
 * @param endTimeStr End ISO string.
 * @param timeZoneID IANA timezone ID (such as "America/New_York").
 * @param includeDay Include the day in the formatted string.
 * @param labelMode How to show the timezone (offset, abbreviation, or hidden).
 */
export const getDurationString = (
  startTimeStr?: string,
  endTimeStr?: string,
  timeZoneID?: string,
  includeDay: boolean = false,
  labelMode: TimeZoneLabelMode = TimeZoneLabelMode.offset,
) => {
  if (!startTimeStr || !endTimeStr || !timeZoneID) {
    return '';
  }
  const endFormat = 'hh:mm A';
  const startFormat = includeDay ? 'ddd MMM D hh:mm A' : endFormat;
  const startDate = moment(startTimeStr);
  const endDate = moment(endTimeStr);
  const startText = startDate.tz(timeZoneID).format(startFormat);
  const endText = endDate.tz(timeZoneID).format(endFormat);
  return withTimeZoneLabel(`${startText} - ${endText}`, timeZoneID, startTimeStr, labelMode);
};

/**
 * Returns a formatted start time with timezone label for forum event threads.
 * @param startTimeStr Start ISO string.
 * @param timeZoneID IANA timezone ID (such as "America/New_York").
 * @param labelMode How to show the timezone (offset, abbreviation, or hidden).
 */
export const getEventTimeString = (
  startTimeStr?: string,
  timeZoneID?: string,
  labelMode: TimeZoneLabelMode = TimeZoneLabelMode.offset,
) => {
  if (!startTimeStr || !timeZoneID) {
    return '';
  }
  const startFormat = 'ddd MMM DD hh:mm A';
  const startDate = moment(startTimeStr);
  const text = startDate.tz(timeZoneID).format(startFormat);
  return withTimeZoneLabel(text, timeZoneID, startTimeStr, labelMode);
};

export const getBoatTimeMoment = (dateTimeStr: string, timeZoneID: string) => {
  const date = moment(dateTimeStr);
  return date.tz(timeZoneID);
};

/**
 * Return hours and minutes of a Date in a given IANA timezone (e.g. from tzAtTime).
 * Use this instead of date.getHours()/getMinutes() when the time should be shown in
 * the event's or boat's timezone rather than the device's.
 */
export const getTimePartsInTz = (date: Date, timeZoneID: string): {hours: number; minutes: number} => {
  const m = moment(date).tz(timeZoneID);
  return {hours: m.hours(), minutes: m.minutes()};
};

/**
 * Takes a number of minutes as input and returns a human-compatible string of that duration.
 * For example: 30 -> 30 Minutes, 90 -> 1 hour 30 minutes.
 * ChatGPT wrote the base, I made some modifications.
 * @param minutes Number of minutes
 * @TODO replace this with https://www.npmjs.com/package/humanize-duration
 */
export const formatMinutesToHumanReadable = (minutes: number) => {
  const duration = moment.duration(minutes, 'minutes');
  const hours = duration.hours();
  const minutesRemainder = duration.minutes();

  let formattedString = '';

  if (hours > 0) {
    formattedString += `${hours} ${pluralize('hour', hours)}`;
  }

  if (minutesRemainder > 0) {
    formattedString += ` ${minutesRemainder} ${pluralize('minute', minutesRemainder)}`;
  }

  return formattedString.trim();
};

/**
 * Takes a number of seconds as input and returns a human-compatible string of that duration.
 * For example: 30 -> 30 seconds, 90 -> 1 minute 30 seconds, 300 -> 5 minutes.
 *
 * @param seconds Number of seconds
 */
export const formatSecondsToHumanReadable = (seconds: number) => {
  const duration = moment.duration(seconds, 'seconds');
  const hours = duration.hours();
  const minutes = duration.minutes();
  const secondsRemainder = duration.seconds();

  let formattedString = '';

  if (hours > 0) {
    formattedString += `${hours} ${pluralize('hour', hours)}`;
  }

  if (minutes > 0) {
    formattedString += ` ${minutes} ${pluralize('minute', minutes)}`;
  }

  if (secondsRemainder > 0 || formattedString.length === 0) {
    formattedString += ` ${secondsRemainder} ${pluralize('second', secondsRemainder)}`;
  }

  return formattedString.trim();
};

// Formatter for relative time
export const timeAgo = new TimeAgo('en-US');

/**
 * ChatGPT based on the useDateTime above.
 * This only updates every n minutes, not on the nth minute.
 * @deprecated
 */
export const useRefreshingDate = (minutes: number = 5) => {
  const [lastRefresh, setLastRefresh] = useState(new Date());

  useEffect(() => {
    const intervalId = setInterval(
      () => {
        // Trigger a state refresh every 15 minutes
        setLastRefresh(new Date());
      },
      minutes * 60 * 1000,
    ); // 15 minutes in milliseconds

    // Clear the interval on component unmount
    return () => clearInterval(intervalId);
  }, [minutes]); // Empty dependency array ensures the effect runs only once on mount

  return lastRefresh;
};

/**
 * Check if two time ranges overlap.
 * Two events overlap if the first event starts before the second ends AND the first event ends after the second starts.
 * @param start1 Start time of the first event (ISO string)
 * @param end1 End time of the first event (ISO string)
 * @param start2 Start time of the second event (ISO string)
 * @param end2 End time of the second event (ISO string)
 * @returns true if the events overlap in time, false otherwise
 */
export const eventsOverlap = (start1: string, end1: string, start2: string, end2: string): boolean => {
  return new Date(start1) < new Date(end2) && new Date(end1) > new Date(start2);
};
