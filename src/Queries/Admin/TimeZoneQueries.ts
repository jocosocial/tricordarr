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
    staleTime: STALE.HOURS.TWENTY_FOUR,
    enabled: false, // default: only TimeZoneChangesProvider enables when oobeCompleted
    ...options,
  });
};
