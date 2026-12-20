import React, {type PropsWithChildren, useMemo} from 'react';

import {CruiseContext} from '#src/Context/Contexts/CruiseContext';
import {useServerProfile} from '#src/Hooks/Server/useServerProfile';
import {useTimeZone} from '#src/Hooks/Time/useTimeZone';
import useDateTime from '#src/Libraries/DateTime';
import {getCruiseSpan, getCruiseToday} from '#src/Libraries/Time/CruiseCalendar';

/**
 * Provides the sailing's dates and where "now" is in it. Everything is worked out in the ship's zone and the port
 * calendar by `getCruiseCalendar`, so it does not depend on the device's zone. The day rolls over at the server's day
 * boundary hour (3AM by default) because many people stay up late; Swiftarr filters its day-based endpoints the same
 * way. See https://github.com/jocosocial/tricordarr/issues/282.
 */
export const CruiseProvider = ({children}: PropsWithChildren) => {
  const {cruiseStartDate: startDate, cruiseLength, dayBoundaryHour, portTimeZoneID} = useServerProfile();
  const {zones} = useTimeZone();
  // Ticks every minute, not every hour: the hour is floored in the device zone, which in a half-hour zone is up to 30
  // minutes before the ship's own hour, so the day would roll over late.
  const now = useDateTime('minute');

  const span = useMemo(
    () => getCruiseSpan(startDate, cruiseLength, portTimeZoneID),
    [startDate, cruiseLength, portTimeZoneID],
  );
  const today = getCruiseToday({now, startDate, endDate: span.endDate, cruiseLength, zones, dayBoundaryHour});
  const {cruiseDayToday, adjustedCruiseDayToday, cruiseDayIndex, adjustedCruiseDayIndex, daysSince} = today;

  // The values change a few times a day, not a minute, so consumers re-render only when one does.
  const value = useMemo(
    () => ({
      startDate,
      cruiseLength,
      portTimeZoneID,
      ...span,
      cruiseDayToday,
      adjustedCruiseDayToday,
      cruiseDayIndex,
      adjustedCruiseDayIndex,
      daysSince,
    }),
    [
      startDate,
      cruiseLength,
      portTimeZoneID,
      span,
      cruiseDayToday,
      adjustedCruiseDayToday,
      cruiseDayIndex,
      adjustedCruiseDayIndex,
      daysSince,
    ],
  );

  return <CruiseContext.Provider value={value}>{children}</CruiseContext.Provider>;
};
