import moment from 'moment-timezone';
import {useCallback} from 'react';

import {useConfig} from '#src/Context/Contexts/ConfigContext';
import {useTimeZone} from '#src/Hooks/Time/useTimeZone';

/**
 * Returns a function giving the epoch milliseconds of the end of the current ship day: where a "dismiss for today"
 * ends. Computed in the ship's time zone (not the device's, which may be the very thing that is wrong). When the late
 * day flip is enabled the day rolls over at 03:00 ship time, matching TimeProvider.getAdjustedMoment.
 */
export const useEndOfShipDay = () => {
  const {appConfig} = useConfig();
  const {tzAtTime} = useTimeZone();
  const enableLateDayFlip = appConfig.schedule.enableLateDayFlip;

  return useCallback((): number => {
    const now = new Date();
    const m = moment(now).tz(tzAtTime(now));
    if (enableLateDayFlip) {
      m.subtract(3, 'hours');
    }
    m.endOf('day');
    if (enableLateDayFlip) {
      m.add(3, 'hours');
    }
    return m.valueOf();
  }, [enableLateDayFlip, tzAtTime]);
};
