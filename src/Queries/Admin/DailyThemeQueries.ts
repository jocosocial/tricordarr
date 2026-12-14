import {ADMIN_DAILY_THEME_SCHEDULE_VERIFY_ENDPOINT} from '#src/Queries/Admin/AdminCacheKeys';
import {useTokenAuthQuery} from '#src/Queries/TokenAuthQuery';
import {
  type DailyThemeUpdateDifferenceData,
  DailyThemeUpdateDifferenceDataSchema,
} from '#src/Structs/AdminControllerStructs';
import type {DailyThemeScheduleQuery} from '#src/Structs/QueryStructs';

/**
 * Compares the daily themes with the theme days in the schedule. Nothing is changed on the server.
 *
 * @param queryParams Holds the cruise day offset, which is part of the cache key.
 */
export const useDailyThemeScheduleVerifyQuery = (queryParams: DailyThemeScheduleQuery, options = {}) => {
  return useTokenAuthQuery<DailyThemeUpdateDifferenceData, DailyThemeScheduleQuery>(
    ADMIN_DAILY_THEME_SCHEDULE_VERIFY_ENDPOINT,
    {...options, schema: DailyThemeUpdateDifferenceDataSchema},
    queryParams,
  );
};
