/**
 * How far the device clock may be from the server's before the app corrects its own "now" and warns. A hand-set clock
 * that is merely a little off is usually within a minute or two (and the measurement has whole-second precision and
 * network delay in it); a wrong time zone chosen by hand is 30 minutes or more.
 */
export const CLOCK_SKEW_THRESHOLD_MS = 5 * 60 * 1000;

/** A change in the measured skew smaller than this is network jitter, not news. */
export const SKEW_NOISE_MS = 2000;

/** How old a response may be, by the device clock, and still be a fresh measurement. */
export const CLOCK_SKEW_FRESH_MS = 60 * 1000;

/**
 * Server now minus device now at the moment a response carrying the server's clock arrived. Positive when the device
 * clock is behind. Undefined when the server time cannot be read.
 *
 * @param serverTimeISO `UserNotificationData.serverTime`.
 * @param receivedAtMs Device epoch milliseconds when that response arrived (a query's `dataUpdatedAt`), never "now":
 * a response restored from storage is paired with its own receive time.
 */
export const measureClockSkewMs = (serverTimeISO: string, receivedAtMs: number): number | undefined => {
  const server = Date.parse(serverTimeISO);
  return Number.isNaN(server) ? undefined : server - receivedAtMs;
};

/**
 * Whether a skew is large enough to act on. Below this it is noise, and the device clock is used as it is.
 */
export const isClockSkewed = (skewMs: number | undefined): skewMs is number =>
  skewMs !== undefined && Math.abs(skewMs) > CLOCK_SKEW_THRESHOLD_MS;

/**
 * What is added to the device clock to get the app's "now": the skew when it is large enough to act on, otherwise
 * nothing.
 */
export const getClockCorrectionMs = (skewMs: number | undefined): number => (isClockSkewed(skewMs) ? skewMs : 0);

/**
 * Whether a response arrived recently enough, by the device clock now, to measure against. A response restored from
 * storage, or one received before the user changed the clock, is not: its receive time is on a clock that may no longer
 * be the device's. The next poll, seconds later, measures again.
 *
 * @param receivedAtMs When the response arrived (`dataUpdatedAt`).
 * @param deviceNowMs The device clock now.
 */
export const isFreshMeasurement = (receivedAtMs: number, deviceNowMs: number): boolean =>
  receivedAtMs > 0 && Math.abs(deviceNowMs - receivedAtMs) <= CLOCK_SKEW_FRESH_MS;

/**
 * The size of a time difference in words, to the minute and whatever its sign: "1 hour", "3 hours 30 minutes".
 */
export const describeDuration = (durationMs: number): string => {
  const totalMinutes = Math.round(Math.abs(durationMs) / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  const parts: string[] = [];
  if (hours > 0) {
    parts.push(`${hours} ${hours === 1 ? 'hour' : 'hours'}`);
  }
  if (minutes > 0 && hours < 24) {
    parts.push(`${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`);
  }
  return parts.join(' ');
};

/**
 * The size of a skew in words for a warning: "about 1 hour", "about 3 hours 30 minutes", "about 12 minutes".
 */
export const describeClockSkew = (skewMs: number): string => `about ${describeDuration(skewMs)}`;

/**
 * The measured clock skew and the "now" it corrects. See `createClockSkewStore`.
 */
export interface ClockSkewStore {
  /** The last measured skew, or undefined before any measurement. */
  getSkewMs: () => number | undefined;
  /** What is added to the device clock: the skew when it is above the threshold, otherwise nothing. */
  getCorrectionMs: () => number;
  /** The device clock plus the correction: the app's "now" for anything on the schedule. */
  getCorrectedNow: () => Date;
  /** Records a measurement. Undefined clears it. */
  setSkewMs: (skewMs: number | undefined) => void;
  /** Calls back whenever the skew changes. Returns the unsubscribe. */
  subscribe: (listener: () => void) => () => void;
}

/**
 * A tiny subscribable holder of the clock skew. The clock is a parameter so a test never depends on the real one.
 * Timestamps, logs, deadlines and network code keep using the device clock (see
 * docs/conventions/concepts/time.md); only what is compared with the schedule uses `getCorrectedNow`.
 *
 * @param deviceNow The device clock in epoch milliseconds.
 */
export const createClockSkewStore = (deviceNow: () => number = Date.now): ClockSkewStore => {
  let skewMs: number | undefined;
  const listeners = new Set<() => void>();
  const getCorrectionMs = () => getClockCorrectionMs(skewMs);
  return {
    getSkewMs: () => skewMs,
    getCorrectionMs,
    getCorrectedNow: () => new Date(deviceNow() + getCorrectionMs()),
    setSkewMs: next => {
      // Every poll measures a slightly different number (network delay). Keep the old one, and tell nobody, unless the
      // change is more than that noise, so a steady clock does not re-render everything on every poll.
      const unchanged =
        next === skewMs || (next !== undefined && skewMs !== undefined && Math.abs(next - skewMs) < SKEW_NOISE_MS);
      if (unchanged) {
        return;
      }
      skewMs = next;
      listeners.forEach(listener => listener());
    },
    subscribe: listener => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
};

/** The app's one clock skew store. */
export const clockSkewStore = createClockSkewStore();

/**
 * The app's "now" for the schedule: the device clock corrected by the measured skew once that is above the threshold.
 * Pass the result down as a parameter; do not call it deep inside pure code.
 */
export const getCorrectedNow = (): Date => clockSkewStore.getCorrectedNow();

/**
 * How the device clock compares with the server's, for the Time Zone screen: the measured difference, which way, and
 * whether the app is correcting for it.
 *
 * @param skewMs Server time minus device time, or undefined when nothing has been measured.
 */
export const describeClockSkewStatus = (skewMs: number | undefined): string => {
  if (skewMs === undefined) {
    return 'Not measured yet';
  }
  const seconds = Math.round(Math.abs(skewMs) / 1000);
  const size = seconds < 90 ? `${seconds} ${seconds === 1 ? 'second' : 'seconds'}` : describeDuration(skewMs);
  const direction = skewMs > 0 ? 'behind' : 'ahead of';
  if (isClockSkewed(skewMs)) {
    return `${size} ${direction} the server. The app is correcting for it.`;
  }
  return seconds === 0 ? 'Matches the server' : `${size} ${direction} the server, which is close enough`;
};

/**
 * The text of the clock warning. It says the clock is wrong (not the zone), by about how much and which way, that the
 * app is showing ship time anyway, and what to do.
 *
 * @param skewMs Server time minus device time. Positive means the device clock is behind.
 */
export const getClockWarningMessage = (skewMs: number): string =>
  `Your device clock is ${describeClockSkew(skewMs)} ${skewMs > 0 ? 'behind' : 'ahead of'} the server. ` +
  'Twitarr is showing ship time anyway. Fix Date & Time in your device settings.';

/**
 * Whether the clock warning should be shown. Unlike the zone warning it needs a measured skew, so the developer force
 * option does not apply. The silence and snooze settings cover both warnings.
 */
export function shouldShowClockWarning(params: {
  preRegistrationMode: boolean;
  clockSkewMs?: number;
  silenceTimezoneWarnings: boolean;
  snoozeUntil?: number;
  now: number;
}): boolean {
  return (
    !params.preRegistrationMode &&
    isClockSkewed(params.clockSkewMs) &&
    !params.silenceTimezoneWarnings &&
    !(params.snoozeUntil !== undefined && params.now < params.snoozeUntil)
  );
}
