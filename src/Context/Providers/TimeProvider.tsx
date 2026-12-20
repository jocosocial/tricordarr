import moment from 'moment-timezone';
import React, {type PropsWithChildren, useCallback} from 'react';

import {TimeContext} from '#src/Context/Contexts/TimeContext';
import {useServerProfile} from '#src/Hooks/Server/useServerProfile';
import {useClockSkewMeasurement} from '#src/Hooks/Time/useClockSkewMeasurement';
import {useTimeZone} from '#src/Hooks/Time/useTimeZone';
import {useTimeZoneWarning} from '#src/Hooks/Time/useTimeZoneWarning';

export const TimeProvider = ({children}: PropsWithChildren) => {
  const {showTimeZoneWarning, showClockWarning, clockSkewMs} = useTimeZoneWarning();
  useClockSkewMeasurement();
  const {dayBoundaryHour} = useServerProfile();
  const {tzAtTime} = useTimeZone();

  const getAdjustedMoment = useCallback(
    (timestamp: string) => {
      const date = new Date(timestamp);
      const tz = tzAtTime(date);
      return moment(timestamp).tz(tz).subtract(dayBoundaryHour, 'hours');
    },
    [dayBoundaryHour, tzAtTime],
  );

  return (
    <TimeContext.Provider value={{showTimeZoneWarning, showClockWarning, clockSkewMs, getAdjustedMoment}}>
      {children}
    </TimeContext.Provider>
  );
};
