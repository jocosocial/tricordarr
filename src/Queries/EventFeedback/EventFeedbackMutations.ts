import {useQueryClient} from '@tanstack/react-query';

import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {useEventFeedbackCacheReducer} from '#src/Hooks/EventFeedback/useEventFeedbackCacheReducer';
import {getFeedbackReportCacheKeys, getFeedbackStatsCacheKeys} from '#src/Queries/Admin/AdminCacheKeys';
import {useTokenAuthMutation} from '#src/Queries/TokenAuthMutation';
import type {EventFeedbackData} from '#src/Structs/ControllerStructs';

/**
 * Creates or updates the current user's host feedback for an event.
 * POST `/api/v3/feedback`; uniqued per user+event.
 *
 * On success the submitted feedback is written to the event's feedback report and the event list.
 * The admin report and stats are server-generated payloads (rule 7.1) and stay on invalidation.
 */
export const useEventFeedbackCreateMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const queryClient = useQueryClient();
  const {submitFeedback} = useEventFeedbackCacheReducer();

  const mutationFn = async (feedbackData: EventFeedbackData) => {
    return await apiPost<void, EventFeedbackData>('/feedback', feedbackData);
  };

  return useTokenAuthMutation(mutationFn, {
    onSuccess: (_data, variables) => {
      submitFeedback(variables);
      // Rule 7.1, server-generated payloads: the admin report list and its stats are built by Swiftarr
      // and are exempt from the reducer pattern.
      getFeedbackReportCacheKeys()
        .concat(getFeedbackStatsCacheKeys())
        .forEach(key => queryClient.invalidateQueries({queryKey: key}));
    },
  });
};
