import {useMemo} from 'react';

import {useCruise} from '#src/Context/Contexts/CruiseContext';
import {useServerProfile} from '#src/Hooks/Server/useServerProfile';
import {useTimeZone} from '#src/Hooks/Time/useTimeZone';
import useDateTime from '#src/Libraries/DateTime';
import {getApparentNow} from '#src/Libraries/Time/ApparentNow';
import {getMinutesIntoDay} from '#src/Libraries/Time/DayPlannerTime';

/**
 * Where to draw a "now" line on a day's timeline: the minutes of real time since the day started, kept up to date, or null
 * when the day is not today. Off season it is the day of the sailing that today stands for.
 * @param cruiseDay The cruise day (1-indexed) being shown.
 */
export const useNowMinutesIntoDay = (dayStart: Date, dayEnd: Date, cruiseDay: number | undefined): number | null => {
  const {startDate, endDate, adjustedCruiseDayToday} = useCruise();
  const {zones} = useTimeZone();
  const {dayBoundaryHour} = useServerProfile();
  const now = useDateTime('minute');

  return useMemo(() => {
    if (!startDate || !endDate || cruiseDay === undefined || cruiseDay !== adjustedCruiseDayToday) {
      return null;
    }
    const {instant} = getApparentNow({now, startDate, endDate, zones, dayBoundaryHour});
    return getMinutesIntoDay(dayStart, dayEnd, instant);
  }, [now, cruiseDay, adjustedCruiseDayToday, startDate, endDate, dayStart, dayEnd, zones, dayBoundaryHour]);
};
