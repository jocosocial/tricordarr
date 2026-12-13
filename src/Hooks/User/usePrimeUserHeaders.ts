import {useCallback} from 'react';

import {useUserCacheReducer} from '#src/Hooks/User/useUserCacheReducer';
import {joinHeaderUserIDs} from '#src/Libraries/Users/UserIDList';
import type {UserHeader} from '#src/Structs/ControllerStructs';

/**
 * Returns a function that seeds the user header cache from headers the caller holds and returns their
 * IDs joined for a route param, so a screen opened with `initialUserIDs` renders without waiting on a fetch.
 */
export const usePrimeUserHeaders = () => {
  const {primeHeader} = useUserCacheReducer();
  return useCallback(
    (headers: UserHeader[]): string => {
      headers.forEach(primeHeader);
      return joinHeaderUserIDs(headers);
    },
    [primeHeader],
  );
};
