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
import type {CruiseDayData, CruiseDayTime, StartEndTime} from '#src/Types';
import type {StartTime} from '#src/Types/FormValues';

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
  const date = new Date();
  return differenceInMilliseconds(add(start(date), 1), date);
}

function startOfThreshold(threshold: keyof typeof thresholdMap) {
  if (!threshold) {
    return new Date();
  } else {
    return thresholdMap[threshold].start(new Date());
  }
}

/**
 * This was lifted directly from the internet.
 * https://dev.to/dcwither/tracking-time-with-react-hooks-4b8b
 *
 * Make a date object that react-ifys itself and makes it available as a hook.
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

      // When the app returns from background/sleep, setTimeout callbacks may
      // have been suspended. Force an immediate refresh so the UI catches up.
      const subscription = AppState.addEventListener('change', state => {
        if (state === 'active') {
          scheduleNext();
        }
      });

      return () => {
        clearTimeout(timer.current);
        subscription.remove();
      };
    }
  }, [threshold]);

  return date;
}

/**
  Determine the "virtual day index of the cruise". For example: Let's say today is Sunday Oct 22 2023, long after
  the actual 2023 cruise. We want to simulate that today is actually the "1st day of the cruise" (cruiseday=1).
  Sunday is 0 in JavaScript date-fns, 1 in Swift.
  https://github.com/jocosocial/swiftarr/blob/70d83bc65e1a70557e6eb12ed941ea01973aca27/Sources/App/Site/SiteEventsController.swift#L144-L149
 */
export const getCruiseDay: (today: Date, cruiseStartDayOfWeek: number) => number = (
  today: Date,
  cruiseStartDayOfWeek: number,
) => {
  // Map the day of the week to a number.
  const weekday = today.getDay();
  // Do maths. We add an extra 1 to the weekday and cruiseStartDayOfWeek because Swift and JavaScript assign values differently.
  return ((7 + (weekday + 1) - (cruiseStartDayOfWeek + 1)) % 7) + 1;
};

export const getCruiseDays = (startDate: Date, cruiseLength: number) => {
  let cruiseDayNameIndex = startDate.getDay();
  let cruiseDays: CruiseDayData[] = [];
  for (let i = 0; i < cruiseLength; i++) {
    if (cruiseDayNameIndex > 6) {
      cruiseDayNameIndex -= 7;
    }
    cruiseDays.push(getCruiseDayData(startDate, i + 1));
    cruiseDayNameIndex += 1;
  }

  return cruiseDays;
};

/**
 * Get CruiseDayData for the current day. In Swiftarr we use cruiseday a bit inconsistently.
 * Events and PersonalEvents index starting at 1 (embarkation day) whereas LFGs index starting
 * at 0 (embarkation day). Regardless this should take a day index.
 * @param startDate
 * @param cruiseDayIndex 1-indexed (Event-style) index of the day of the week.
 */
export const getCruiseDayData = (startDate: Date, cruiseDayIndex: number): CruiseDayData => {
  return {
    cruiseDay: cruiseDayIndex,
    date: addDays(startDate, cruiseDayIndex - 1),
  };
};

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
  const startFormat = 'ddd MMM D hh:mm A';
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
 * Return the start of the calendar day (midnight) in the given timezone for the given instant.
 * Useful for form date pickers when the "day" should be in boat/event timezone.
 */
export const getStartOfDayInTz = (date: Date, timeZoneID: string): Date => {
  return moment(date).tz(timeZoneID).startOf('day').toDate();
};

/**
 * Calculate the minute offset between two time zones at a given date.
 * Positive means towards UTC (going into the future), negative means
 * away from UTC (going into the past).
 * @param originTimeZoneID Time zone you feel like you're in all the time.
 * @param compareTimeZoneID Time zone of the reference date.
 * @param compareDateStr The reference date.
 */
export const getTimeZoneOffset = (originTimeZoneID: string, compareTimeZoneID: string, compareDateStr: string) => {
  let offset = 0;

  // Get the time in both time zones
  const originTime = moment(compareDateStr).tz(originTimeZoneID);
  const compareTime = moment(compareDateStr).tz(compareTimeZoneID);

  // Calculate the minute offset. Positive means towards UTC (going into the future),
  // negative means away from UTC (going into the past).
  offset = compareTime.utcOffset() - originTime.utcOffset();
  return offset;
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

/**
 * Calculate the number of minutes of offset exist between the events scheduled time
 * and what the API reports the event to be at.
 * This is a convenience wrapper since startTime and timeZoneID are optional on a number
 * of objects from the API.
 * @param originTimeZoneID The Port Time Zone ID such as "America/New_York".
 * @param startTime String of the starting time of the event.
 * @param timeZoneID Time zone of the event such as "America/New_York".
 */
export const getEventTimezoneOffset = (originTimeZoneID: string, startTime?: string, timeZoneID?: string) => {
  if (startTime && timeZoneID) {
    return getTimeZoneOffset(originTimeZoneID, timeZoneID, startTime);
  }
  return 0;
};

/**
 * Swift measures time from 2001-01-01 instead of the Unix epoch like every other
 * system on the planet. Pass seconds since that arbitrary reference date and we'll
 * give you a proper ISO8601 string. If you already have a string (e.g. from the API),
 * we return it unchanged.
 */
export function swiftTimestampToISO(raw: string | number): string {
  if (typeof raw === 'string') {
    return raw;
  }
  // 978307200 = seconds from Unix epoch (1970-01-01) to Swift's reference (2001-01-01)
  return new Date((978307200 + raw) * 1000).toISOString();
}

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
 * Returns a Date() that pretends like we're on the sailing. Basically takes
 * "today" and transposes it to the sailing week based on the cruise startDate.
 * This does not do anything with the current time.
 * @param startDate Start Date() of the cruise.
 * @param adjustedCruiseDayToday Day index of the cruise.
 */
export const getApparentCruiseDate = (startDate: Date, adjustedCruiseDayToday: number) => {
  const apparentCruiseDate = new Date(startDate);
  apparentCruiseDate.setDate(startDate.getDate() + (adjustedCruiseDayToday - 1));
  return apparentCruiseDate;
};

/**
 * The DatePickerModal returns a Date with the time component set to 23:59:59.999Z
 * The TimePickerModal stores its data in another field which is then smashed together
 * with the DatePickerModal and Duration values to form the start and end dates.
 * Leaving the extra precision in there is a problem for things that expect the
 * schedule item to start on the whole minute. This function is a wrapper around
 * this smashing.
 * @param startDate Arbitrary precision Date with the starting Date of the schedule.
 * @param startTime Object containing the hours and minutes that the thing starts (device-local).
 * @param duration How long the thing is.
 */
export const getScheduleItemStartEndTime = (
  startDate: Date | string,
  startTime: StartTime,
  duration: string | number,
): StartEndTime => {
  const eventStartTime = new Date(startDate);
  eventStartTime.setHours(startTime.hours);
  eventStartTime.setMinutes(startTime.minutes);
  eventStartTime.setSeconds(0);
  eventStartTime.setMilliseconds(0);

  const eventEndTime = addMinutes(eventStartTime, Number(duration));
  return {startTime: eventStartTime, endTime: eventEndTime};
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
