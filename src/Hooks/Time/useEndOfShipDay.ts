import moment from 'moment-timezone';
import {useCallback} from 'react';

import {useServerProfile} from '#src/Hooks/Server/useServerProfile';
import {useTimeZone} from '#src/Hooks/Time/useTimeZone';
import {getCorrectedNow} from '#src/Libraries/Time/ClockSkew';

/**
 * Returns a function giving the epoch milliseconds of the end of the current ship day: where a "dismiss for today"
 * ends. Computed in the ship's time zone (not the device's, which may be the very thing that is wrong). The day rolls
 * over at the server's day boundary hour (03:00 by default), matching TimeProvider.getAdjustedMoment.
 */
export const useEndOfShipDay = () => {
  const {tzAtTime} = useTimeZone();
  const {dayBoundaryHour} = useServerProfile();

  return useCallback((): number => {
    const now = getCorrectedNow();
    const m = moment(now).tz(tzAtTime(now));
    m.subtract(dayBoundaryHour, 'hours');
    m.endOf('day');
    m.add(dayBoundaryHour, 'hours');
    return m.valueOf();
  }, [dayBoundaryHour, tzAtTime]);
};
