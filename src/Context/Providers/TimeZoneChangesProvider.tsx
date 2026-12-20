import React, {type PropsWithChildren, useEffect, useRef} from 'react';

import {useOobe} from '#src/Context/Contexts/OobeContext';
import {usePreRegistration} from '#src/Context/Contexts/PreRegistrationContext';
import {useTimeZone} from '#src/Hooks/Time/useTimeZone';
import {mayRefetchZoneTable, zoneTableDisagrees} from '#src/Libraries/Time/ZoneTable';
import {useTimeZoneChangesQuery} from '#src/Queries/Admin/TimeZoneQueries';
import {useUserNotificationDataQuery} from '#src/Queries/Alert/NotificationQueries';

/**
 * Mounts the timezone changes query so data is in cache before the user opens the schedule or day planner. It also
 * heals a stale copy of the table: when the server says the ship is in a different zone than the table does at the
 * server's own "now" (an admin edited the table), it fetches the table again, at most once every few minutes. No
 * context value.
 */
export const TimeZoneChangesProvider = ({children}: PropsWithChildren) => {
  const {oobeCompleted} = useOobe();
  const {preRegistrationMode} = usePreRegistration();
  const {refetch} = useTimeZoneChangesQuery({enabled: oobeCompleted});
  const {zones} = useTimeZone();
  const {data: notificationData} = useUserNotificationDataQuery({enabled: oobeCompleted && !preRegistrationMode});
  const lastAttempt = useRef<number | undefined>(undefined);
  const serverTimeZoneID = notificationData?.serverTimeZoneID;
  const serverTime = notificationData?.serverTime;

  useEffect(() => {
    if (
      !oobeCompleted ||
      !serverTimeZoneID ||
      !serverTime ||
      !zoneTableDisagrees(zones, serverTimeZoneID, serverTime)
    ) {
      return;
    }
    // The device clock on purpose: this paces our own requests and has nothing to do with the schedule.
    const nowMs = Date.now();
    if (!mayRefetchZoneTable(lastAttempt.current, nowMs)) {
      return;
    }
    lastAttempt.current = nowMs;
    void refetch();
  }, [oobeCompleted, serverTimeZoneID, serverTime, zones, refetch]);

  return <>{children}</>;
};
