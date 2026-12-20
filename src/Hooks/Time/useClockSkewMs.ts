import {useSyncExternalStore} from 'react';

import {clockSkewStore} from '#src/Libraries/Time/ClockSkew';

/**
 * The last measured clock skew in milliseconds (server minus device), live. Undefined before the first measurement.
 */
export const useClockSkewMs = (): number | undefined =>
  useSyncExternalStore(clockSkewStore.subscribe, clockSkewStore.getSkewMs);
