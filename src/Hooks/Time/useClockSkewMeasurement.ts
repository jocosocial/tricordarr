import {useEffect} from 'react';

import {useOobe} from '#src/Context/Contexts/OobeContext';
import {usePreRegistration} from '#src/Context/Contexts/PreRegistrationContext';
import {clockSkewStore, isFreshMeasurement, measureClockSkewMs} from '#src/Libraries/Time/ClockSkew';
import {useUserNotificationDataQuery} from '#src/Queries/Alert/NotificationQueries';

/**
 * Measures how far the device clock is from the server's each time a fresh `UserNotificationData` arrives, and records it
 * in the clock skew store, which the schedule's "now" reads. The measurement pairs the server's `serverTime` with the
 * device time its response arrived (`dataUpdatedAt`), so a response restored from storage is paired with its own receive
 * time, and one received before the user changed the clock is skipped; the next poll measures again. Mount it once.
 * Before sign in, and in pre-registration, there is no `serverTime` and the device clock is used as it is.
 */
export const useClockSkewMeasurement = () => {
  const {oobeCompleted} = useOobe();
  const {preRegistrationMode} = usePreRegistration();
  const {data, dataUpdatedAt} = useUserNotificationDataQuery({enabled: oobeCompleted && !preRegistrationMode});
  const serverTime = data?.serverTime;

  useEffect(() => {
    // Date.now() here is the device clock on purpose: it is what dataUpdatedAt was read from.
    if (!serverTime || !isFreshMeasurement(dataUpdatedAt, Date.now())) {
      return;
    }
    const skewMs = measureClockSkewMs(serverTime, dataUpdatedAt);
    if (skewMs !== undefined) {
      clockSkewStore.setSkewMs(skewMs);
    }
  }, [serverTime, dataUpdatedAt]);
};
