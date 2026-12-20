import {useMemo} from 'react';

import {getUserSuggestedLocations} from '#src/Libraries/Ship';
import {useLocationsQuery} from '#src/Queries/Locations/LocationQueries';
import {useUserProfileQuery} from '#src/Queries/User/UserQueries';

/**
 * Names of the server's visible locations, as suggestions for a location field. Empty until the list loads,
 * and for a server that predates `GET /locations`, so a form always still accepts any text.
 */
export const usePublicLocationSuggestions = (): string[] => {
  const {data} = useLocationsQuery();
  return useMemo(() => data?.map(location => location.displayName) ?? [], [data]);
};

/**
 * `usePublicLocationSuggestions` with the user's own room added first, for forms about the user's own
 * plans or items (a private event, a Quartermastarr item).
 */
export const useUserLocationSuggestions = (): string[] => {
  const locationNames = usePublicLocationSuggestions();
  const {data: profilePublicData} = useUserProfileQuery();
  return useMemo(() => getUserSuggestedLocations(locationNames, profilePublicData), [locationNames, profilePublicData]);
};
