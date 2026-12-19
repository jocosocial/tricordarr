import {z} from 'zod';

import {STALE} from '#src/Libraries/Time/Time';
import {DAILY_THEMES_ENDPOINT} from '#src/Queries/Alert/NotificationCacheKeys';
import {useOpenQuery} from '#src/Queries/OpenQuery';
import {type DailyThemeData, DailyThemeDataSchema} from '#src/Structs/ControllerStructs';

/**
 * Retrieve the list of daily themes for the cruise.
 * Login not required - Swiftarr serves this via a flex route so anonymous/pre-registration
 * users can see it too (matches /notification/global in NotificationQueries.ts).
 */
export const useDailyThemeQuery = (options = {}) => {
  return useOpenQuery<DailyThemeData[]>(DAILY_THEMES_ENDPOINT, {
    schema: z.array(DailyThemeDataSchema),
    staleTime: STALE.HOURS.TWENTY_FOUR,
    ...options,
  });
};
