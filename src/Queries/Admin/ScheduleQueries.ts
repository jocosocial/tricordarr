import {z} from 'zod';

import {
  ADMIN_SCHEDULE_LOG_LIST_ENDPOINT,
  ADMIN_SCHEDULE_VERIFY_ENDPOINT,
  getAdminScheduleLogEndpoint,
} from '#src/Queries/Admin/AdminCacheKeys';
import {useTokenAuthQuery} from '#src/Queries/TokenAuthQuery';
import {
  type EventUpdateDifferenceData,
  EventUpdateDifferenceDataSchema,
  type EventUpdateLogData,
  EventUpdateLogDataSchema,
} from '#src/Structs/AdminControllerStructs';

export const useScheduleVerifyQuery = (options = {}) => {
  return useTokenAuthQuery<EventUpdateDifferenceData>(ADMIN_SCHEDULE_VERIFY_ENDPOINT, {
    ...options,
    schema: EventUpdateDifferenceDataSchema,
  });
};

export const useScheduleLogQuery = (options = {}) => {
  return useTokenAuthQuery<EventUpdateLogData[]>(ADMIN_SCHEDULE_LOG_LIST_ENDPOINT, {
    ...options,
    schema: z.array(EventUpdateLogDataSchema),
  });
};

export const useScheduleLogEntryQuery = ({logID}: {logID: number}, options = {}) => {
  return useTokenAuthQuery<EventUpdateDifferenceData>(getAdminScheduleLogEndpoint(logID), {
    ...options,
    schema: EventUpdateDifferenceDataSchema,
  });
};
