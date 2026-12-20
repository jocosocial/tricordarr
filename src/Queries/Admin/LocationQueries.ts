import {z} from 'zod';

import {ADMIN_LOCATIONS_ENDPOINT, ADMIN_LOCATIONS_SCHED_VERIFY_ENDPOINT} from '#src/Queries/Admin/AdminCacheKeys';
import {useTokenAuthQuery} from '#src/Queries/TokenAuthQuery';
import {
  type LocationUpdateDifferenceData,
  LocationUpdateDifferenceDataSchema,
} from '#src/Structs/AdminControllerStructs';
import {type LocationData, LocationDataSchema} from '#src/Structs/ControllerStructs';

/** Every location, hidden ones included, sorted by the server. TwitarrTeam and above. */
export const useAdminLocationsQuery = (options = {}) => {
  return useTokenAuthQuery<LocationData[]>(ADMIN_LOCATIONS_ENDPOINT, {
    ...options,
    schema: z.array(LocationDataSchema),
  });
};

/**
 * What loading Sched's venue list would create, modify and delete. The server fetches Sched on each call, and
 * answers 400 when it has no Sched API key. That is a client error, so it is not retried.
 */
export const useAdminLocationsSchedVerifyQuery = (options = {}) => {
  return useTokenAuthQuery<LocationUpdateDifferenceData>(ADMIN_LOCATIONS_SCHED_VERIFY_ENDPOINT, {
    ...options,
    schema: LocationUpdateDifferenceDataSchema,
  });
};
