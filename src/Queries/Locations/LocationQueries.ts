import {z} from 'zod';

import {STALE} from '#src/Libraries/Time/Time';
import {LOCATIONS_ENDPOINT} from '#src/Queries/Locations/LocationCacheKeys';
import {useOpenQuery} from '#src/Queries/OpenQuery';
import {type LocationData, LocationDataSchema} from '#src/Structs/ControllerStructs';

/**
 * The visible locations (venues) that events and LFGs happen at, sorted by the server. Swiftarr serves it
 * without auth, so it works logged out and in pre-registration. It rarely changes, so it stays fresh for a
 * day. A server that predates the endpoint answers 404, which leaves `data` undefined.
 */
export const useLocationsQuery = (options = {}) => {
  return useOpenQuery<LocationData[]>(LOCATIONS_ENDPOINT, {
    schema: z.array(LocationDataSchema),
    staleTime: STALE.HOURS.TWENTY_FOUR,
    // An old server answers 404. The forms and the venue filter work without the list, so don't show an error.
    meta: {silentNotFound: true},
    ...options,
  });
};
