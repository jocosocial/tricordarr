import {useCallback} from 'react';

import {useCruise} from '#src/Context/Contexts/CruiseContext';
import {useServerProfile} from '#src/Hooks/Server/useServerProfile';
import {useTimeZone} from '#src/Hooks/Time/useTimeZone';
import {calcCruiseDayTime} from '#src/Libraries/DateTime';
import type {CruiseDayTime} from '#src/Types';

/**
 * Returns calcCruiseDayTime bound to this cruise's dates, the ship's time zone changes, the port
 * time zone, and the server's day boundary hour, so callers only pass the instant.
 */
export const useCalcCruiseDayTime = (): ((date: Date) => CruiseDayTime) => {
  const {startDate, endDate} = useCruise();
  const {tzAtTime} = useTimeZone();
  const {portTimeZoneID, dayBoundaryHour} = useServerProfile();

  return useCallback(
    (date: Date) => calcCruiseDayTime(date, startDate, endDate, tzAtTime, {dayBoundaryHour, portTimeZoneID}),
    [startDate, endDate, tzAtTime, dayBoundaryHour, portTimeZoneID],
  );
};
