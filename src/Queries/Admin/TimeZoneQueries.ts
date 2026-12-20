import type {UseQueryOptions} from '@tanstack/react-query';
import type {AxiosError} from 'axios';

import {STALE} from '#src/Libraries/Time/Time';
import {ADMIN_TIME_ZONE_CHANGES_ENDPOINT} from '#src/Queries/Admin/AdminCacheKeys';
import {useOpenQuery} from '#src/Queries/OpenQuery';
import {type TimeZoneChangeData, TimeZoneChangeDataSchema} from '#src/Structs/AdminControllerStructs';
import type {ErrorResponse} from '#src/Structs/ControllerStructs';

type TimeZoneChangesQueryOptions = Omit<
  UseQueryOptions<TimeZoneChangeData, AxiosError<ErrorResponse>, TimeZoneChangeData>,
  'initialData' | 'queryKey'
> & {initialData?: () => undefined};

export const useTimeZoneChangesQuery = (options?: TimeZoneChangesQueryOptions) => {
  return useOpenQuery<TimeZoneChangeData>(ADMIN_TIME_ZONE_CHANGES_ENDPOINT, {
    schema: TimeZoneChangeDataSchema,
    // An hour, not a day: after an admin edits the table the copy should follow soon. TimeZoneChangesProvider also
    // refetches at once when the server's zone disagrees with it.
    staleTime: STALE.HOURS.ONE,
    enabled: false, // default: only TimeZoneChangesProvider enables when oobeCompleted
    ...options,
  });
};
