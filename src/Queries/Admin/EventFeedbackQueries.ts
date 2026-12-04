import {z} from 'zod';

import {useTokenAuthQuery} from '#src/Queries/TokenAuthQuery';
import {
  type EventFeedbackReport,
  EventFeedbackReportSchema,
  type EventFeedbackStats,
  EventFeedbackStatsSchema,
} from '#src/Structs/ControllerStructs';

/**
 * Lists all shadow event feedback reports, newest update first.
 */
export const useEventFeedbackReportsQuery = (options = {}) => {
  return useTokenAuthQuery<EventFeedbackReport[]>('/admin/feedback/reports', {
    ...options,
    schema: z.array(EventFeedbackReportSchema),
  });
};

/**
 * Shadow event and feedback response statistics for the admin reports page.
 */
export const useEventFeedbackStatsQuery = (options = {}) => {
  return useTokenAuthQuery<EventFeedbackStats>('/admin/feedback/stats', {...options, schema: EventFeedbackStatsSchema});
};

/**
 * A single feedback report by database ID.
 */
export const useEventFeedbackReportQuery = ({feedbackID}: {feedbackID: string}, options = {}) => {
  return useTokenAuthQuery<EventFeedbackReport>(`/admin/feedback/report/${feedbackID}`, {
    ...options,
    schema: EventFeedbackReportSchema,
  });
};
