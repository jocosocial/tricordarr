import {z} from 'zod';

import {useTokenAuthQuery} from '#src/Queries/TokenAuthQuery';
import {
  type EventUpdateDifferenceData,
  EventUpdateDifferenceDataSchema,
  type EventUpdateLogData,
  EventUpdateLogDataSchema,
} from '#src/Structs/AdminControllerStructs';

export const useScheduleVerifyQuery = (options = {}) => {
  return useTokenAuthQuery<EventUpdateDifferenceData>('/admin/schedule/verify', {
    ...options,
    schema: EventUpdateDifferenceDataSchema,
  });
};

export const useScheduleLogQuery = (options = {}) => {
  return useTokenAuthQuery<EventUpdateLogData[]>('/admin/schedule/viewlog', {
    ...options,
    schema: z.array(EventUpdateLogDataSchema),
  });
};

export const useScheduleLogEntryQuery = ({logID}: {logID: number}, options = {}) => {
  return useTokenAuthQuery<EventUpdateDifferenceData>(`/admin/schedule/viewlog/${logID}`, {
    ...options,
    schema: EventUpdateDifferenceDataSchema,
  });
};
