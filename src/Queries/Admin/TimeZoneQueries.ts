import {UseQueryOptions} from '@tanstack/react-query';
import {AxiosError} from 'axios';

import {STALE} from '#src/Libraries/Time/Time';
import {useOpenQuery} from '#src/Queries/OpenQuery';
import {TimeZoneChangeData, TimeZoneChangeDataSchema} from '#src/Structs/AdminControllerStructs';
import {ErrorResponse} from '#src/Structs/ControllerStructs';

type TimeZoneChangesQueryOptions = Omit<
  UseQueryOptions<TimeZoneChangeData, AxiosError<ErrorResponse>, TimeZoneChangeData>,
  'initialData' | 'queryKey'
> & {initialData?: () => undefined};

export const useTimeZoneChangesQuery = (options?: TimeZoneChangesQueryOptions) => {
  return useOpenQuery<TimeZoneChangeData>('/admin/timezonechanges', {
    schema: TimeZoneChangeDataSchema,
    staleTime: STALE.HOURS.TWENTY_FOUR,
    enabled: false, // default: only TimeZoneChangesProvider enables when oobeCompleted
    ...options,
  });
};
