import {useQueryClient} from '@tanstack/react-query';
import {z} from 'zod';

import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {getFeedbackReportCacheKeys} from '#src/Queries/Admin/AdminCacheKeys';
import {useTokenAuthMutation} from '#src/Queries/TokenAuthMutation';
import {type EventFeedbackReport, EventFeedbackReportSchema} from '#src/Structs/ControllerStructs';

interface EventFeedbackMarkProps {
  feedbackID: string;
  actionable: boolean;
}

/**
 * Marks or clears the actionable flag on a feedback report.
 * POST `/admin/feedback/report/:id/mark` to set, DELETE to clear.
 */
export const useEventFeedbackMarkMutation = () => {
  const {apiPost, apiDelete} = useSwiftarrQueryClient();
  const queryClient = useQueryClient();

  const mutationFn = async ({feedbackID, actionable}: EventFeedbackMarkProps) => {
    if (actionable) {
      return await apiPost(`/admin/feedback/report/${feedbackID}/mark`);
    }
    return await apiDelete(`/admin/feedback/report/${feedbackID}/mark`);
  };

  return useTokenAuthMutation(mutationFn, {
    // Admin screens: exempt from the reducer pattern (rule 7.1), so success invalidates.
    onSuccess: (_data, variables) => {
      getFeedbackReportCacheKeys(variables.feedbackID).forEach(key => queryClient.invalidateQueries({queryKey: key}));
    },
  });
};

/**
 * Fetches all feedback reports for client-side CSV generation. There is no download API.
 */
export const useEventFeedbackDownloadMutation = () => {
  const {apiGet} = useSwiftarrQueryClient();

  const mutationFn = async () => {
    const response = await apiGet<EventFeedbackReport[], undefined>('/admin/feedback/reports', undefined, {
      schema: z.array(EventFeedbackReportSchema),
    });
    return response.data;
  };

  return useTokenAuthMutation(mutationFn);
};
