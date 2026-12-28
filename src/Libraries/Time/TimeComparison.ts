import moment, {type Moment} from 'moment-timezone';

import {describeDuration, getClockCorrectionMs, isClockSkewed} from '#src/Libraries/Time/ClockSkew';
import {formatGmtOffset} from '#src/Libraries/Time/DeviceTime';

/** What one wall clock reads. */
export interface ClockReading {
  hours: number;
  minutes: number;
  seconds: number;
  /** The time in words, such as `2:07 PM`. */
  time: string;
  /** Such as `GMT-4`. */
  offset: string;
  /** Such as `Tue, Mar 9`. */
  date: string;
}

/** Whether the device can be trusted to show ship time: it can, it can't, or nobody knows yet. */
export type TimeComparisonStatus = 'match' | 'mismatch' | 'unchecked';

export interface TimeComparison {
  boat: ClockReading;
  device: ClockReading;
  status: TimeComparisonStatus;
  title: string;
  message: string;
}

interface TimeComparisonOptions {
  /** What the device's own clock says, uncorrected. */
  deviceNow: Date;
  /** The device zone's offset at `deviceNow`, in seconds east of UTC. */
  deviceOffsetSeconds: number;
  /** Server time minus device time in milliseconds, or undefined when nothing has been measured. */
  clockSkewMs?: number;
  /** The ship's zone at an instant. */
  getBoatTimeZoneID: (instant: Date) => string;
  /** Whether the zone table is loaded. Without it the ship's zone is only the port's. */
  hasZoneTable: boolean;
}

const readClock = (local: Moment): ClockReading => ({
  hours: local.hours(),
  minutes: local.minutes(),
  seconds: local.seconds(),
  time: local.format('h:mm A'),
  offset: formatGmtOffset(local.utcOffset() * 60),
  date: local.format('ddd, MMM D'),
});

/**
 * The ship's clock beside the device's, and what to do when they differ. The ship's clock is the app's corrected "now"
 * in the ship's zone, so it always agrees with the schedule. The device's is what the phone itself shows, mistakes
 * included.
 *
 * A wrong zone and a wrong clock are told apart because the fix is different, and both are reported even when they
 * cancel out and the two clocks read the same.
 */
export const compareTimes = ({
  deviceNow,
  deviceOffsetSeconds,
  clockSkewMs,
  getBoatTimeZoneID,
  hasZoneTable,
}: TimeComparisonOptions): TimeComparison => {
  const correctionMs = getClockCorrectionMs(clockSkewMs);
  const boatNow = new Date(deviceNow.getTime() + correctionMs);
  const boatLocal = moment(boatNow).tz(getBoatTimeZoneID(boatNow));
  // Built from the offset, not the zone ID, because the device may name a zone moment doesn't know.
  const deviceLocal = moment(deviceNow).utcOffset(deviceOffsetSeconds / 60);
  const clocks = {boat: readClock(boatLocal), device: readClock(deviceLocal)};

  const zoneDifferenceMs = deviceOffsetSeconds * 1000 - boatLocal.utcOffset() * 60 * 1000;
  const isZoneWrong = zoneDifferenceMs !== 0;
  const isClockWrong = isClockSkewed(clockSkewMs);

  if (!hasZoneTable || (clockSkewMs === undefined && !isZoneWrong)) {
    return {
      ...clocks,
      status: 'unchecked',
      title: 'Not checked with the server yet',
      message: 'Boat Time is a guess until then. Pull down to try again.',
    };
  }
  if (!isZoneWrong && !isClockWrong) {
    return {...clocks, status: 'match', title: 'Your device matches the boat', message: 'Nothing to change.'};
  }

  // How far the device's reading is ahead of the ship's, whatever the reason.
  const aheadMs = zoneDifferenceMs - correctionMs;
  const title = isClockSkewed(aheadMs)
    ? `Your device is ${describeDuration(aheadMs)} ${aheadMs > 0 ? 'ahead of' : 'behind'} the boat`
    : 'Your device needs fixing';
  const message =
    isZoneWrong && isClockWrong
      ? 'The time zone and the clock are both wrong. Fix the time zone first, then the time, in your device settings.'
      : isZoneWrong
        ? 'It’s in a different time zone. Change the time zone in your device settings to match.'
        : 'The time zone is right but the clock is wrong. Fix Date & Time in your device settings.';
  return {...clocks, status: 'mismatch', title, message};
};
