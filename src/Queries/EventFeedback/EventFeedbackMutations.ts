import {useQueryClient} from '@tanstack/react-query';

import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {
  EventFeedbackDataHelpers,
  EventFeedbackReportHelpers,
  EventFeedbackStatsHelpers,
} from '#src/Helpers/Structs/ControllerStructsHelpers';
import {useTokenAuthMutation} from '#src/Queries/TokenAuthMutation';
import type {EventFeedbackData} from '#src/Structs/ControllerStructs';

/**
 * Creates or updates the current user's host feedback for an event.
 * POST `/api/v3/feedback`; uniqued per user+event.
 */
export const useEventFeedbackCreateMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const queryClient = useQueryClient();

  const mutationFn = async (feedbackData: EventFeedbackData) => {
    return await apiPost<void, EventFeedbackData>('/feedback', feedbackData);
  };

  return useTokenAuthMutation(mutationFn, {
    onSuccess: (_data, variables) => {
      EventFeedbackDataHelpers.getCacheKeys(variables.eventUID)
        .concat(EventFeedbackReportHelpers.getCacheKeys())
        .concat(EventFeedbackStatsHelpers.getCacheKeys())
        .forEach(key => queryClient.invalidateQueries({queryKey: key}));
    },
  });
};
