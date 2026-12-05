import {useCallback} from 'react';

import {useConfig} from '#src/Context/Contexts/ConfigContext';
import {useCruise} from '#src/Context/Contexts/CruiseContext';
import {useServerProfile} from '#src/Hooks/Server/useServerProfile';
import {useTimeZone} from '#src/Hooks/Time/useTimeZone';
import {calcCruiseDayTime} from '#src/Libraries/DateTime';
import type {CruiseDayTime} from '#src/Types';

/**
 * Returns calcCruiseDayTime bound to this cruise's dates, the ship's time zone changes, the port
 * time zone, and the user's late day flip setting, so callers only pass the instant.
 */
export const useCalcCruiseDayTime = (): ((date: Date) => CruiseDayTime) => {
  const {appConfig} = useConfig();
  const {startDate, endDate} = useCruise();
  const {tzAtTime} = useTimeZone();
  const {portTimeZoneID} = useServerProfile();
  const lateDayFlip = appConfig.schedule.enableLateDayFlip;

  return useCallback(
    (date: Date) => calcCruiseDayTime(date, startDate, endDate, tzAtTime, {lateDayFlip, portTimeZoneID}),
    [startDate, endDate, tzAtTime, lateDayFlip, portTimeZoneID],
  );
};
