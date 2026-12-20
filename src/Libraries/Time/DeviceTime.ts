import moment from 'moment-timezone';
import {getTimeZone} from 'react-native-localize';

import {createLogger} from '#src/Libraries/Logger';

const logger = createLogger('DeviceTime.ts');

/** Zone IDs already reported as unknown, so the log gets each one once. */
const reportedUnknownZones = new Set<string>();

/**
 * The device's time zone as the operating system says it is right now, such as `America/Chicago`.
 *
 * It asks the native side every time (no caching on the JS side). The JS engine's own `Date` is not a safe source for
 * this: on Android it keeps the zone the process started with and does not notice the user changing it until the app is
 * restarted. This is for describing and comparing the DEVICE's zone (the Time Zone Warning). It is not for anything on
 * the schedule: those use the ship's zone, and nothing about the schedule depends on the device zone.
 */
export const getDeviceTimeZoneID = (): string => {
  try {
    return getTimeZone();
  } catch (error) {
    logger.warn('Could not read the device time zone from the native side.', error);
    return '';
  }
};

/**
 * The device's UTC offset at an instant, in seconds east of UTC (the sign the server's `serverTimeOffset` uses, and the
 * opposite of `Date.getTimezoneOffset()`). It is the offset the device's zone has AT that instant, from the zone's own
 * rules, so a zone that changes its clocks is right on either side of the change.
 *
 * When the zone ID is not one moment-timezone knows (or the native side gave none) it falls back to the JS engine's
 * `getTimezoneOffset()`, which can be stale on Android after a zone change, and logs the ID once.
 *
 * @param instant The instant to read the offset at (the corrected now).
 */
export const getDeviceUtcOffsetSeconds = (instant: Date): number => {
  const zoneID = getDeviceTimeZoneID();
  if (zoneID && moment.tz.zone(zoneID)) {
    return moment.tz(instant, zoneID).utcOffset() * 60;
  }
  if (!reportedUnknownZones.has(zoneID)) {
    reportedUnknownZones.add(zoneID);
    logger.warn(`Unknown device time zone "${zoneID}"; using the JS engine's offset instead.`);
  }
  // `|| 0` keeps UTC from being negative zero.
  return instant.getTimezoneOffset() * -60 || 0;
};

/**
 * Whether the device's UTC offset at an instant differs from the server's. Offsets, not zone IDs, so `America/Detroit`
 * does not differ from `America/New_York`, and `America/Halifax` differs only while the offsets do.
 *
 * @param serverTimeOffsetSeconds `UserNotificationData.serverTimeOffset`, seconds east of UTC.
 * @param instant The instant both offsets are read at.
 */
export const deviceOffsetDiffersFromServer = (serverTimeOffsetSeconds: number, instant: Date): boolean =>
  getDeviceUtcOffsetSeconds(instant) !== serverTimeOffsetSeconds;

/**
 * A UTC offset in words: `UTC-5`, `UTC+5:30`, `UTC+0`. Minutes are shown only when the offset is not whole hours.
 *
 * @param offsetSeconds Seconds east of UTC.
 */
export const formatUtcOffset = (offsetSeconds: number): string => {
  const totalMinutes = Math.round(Math.abs(offsetSeconds) / 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  const sign = offsetSeconds < 0 ? '-' : '+';
  return `UTC${sign}${hours}${minutes ? `:${String(minutes).padStart(2, '0')}` : ''}`;
};
