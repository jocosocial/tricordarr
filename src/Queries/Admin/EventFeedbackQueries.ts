import {z} from 'zod';

import {
  ADMIN_FEEDBACK_REPORTS_ENDPOINT,
  ADMIN_FEEDBACK_STATS_ENDPOINT,
  getAdminFeedbackReportEndpoint,
} from '#src/Queries/Admin/AdminCacheKeys';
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
  return useTokenAuthQuery<EventFeedbackReport[]>(ADMIN_FEEDBACK_REPORTS_ENDPOINT, {
    ...options,
    schema: z.array(EventFeedbackReportSchema),
  });
};

/**
 * Shadow event and feedback response statistics for the admin reports page.
 */
export const useEventFeedbackStatsQuery = (options = {}) => {
  return useTokenAuthQuery<EventFeedbackStats>(ADMIN_FEEDBACK_STATS_ENDPOINT, {
    ...options,
    schema: EventFeedbackStatsSchema,
  });
};

/**
 * A single feedback report by database ID.
 */
export const useEventFeedbackReportQuery = ({feedbackID}: {feedbackID: string}, options = {}) => {
  return useTokenAuthQuery<EventFeedbackReport>(getAdminFeedbackReportEndpoint(feedbackID), {
    ...options,
    schema: EventFeedbackReportSchema,
  });
};
