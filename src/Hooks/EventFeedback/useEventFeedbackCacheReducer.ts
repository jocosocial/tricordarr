import {useQueryClient} from '@tanstack/react-query';
import {useCallback} from 'react';

import {withFeedbackListed, withSubmittedFeedback} from '#src/Libraries/EventFeedback/EventFeedbackCacheReduction';
import {
  EVENT_FEEDBACK_EVENTLIST_ENDPOINT,
  getEventFeedbackByUidEndpoint,
} from '#src/Queries/EventFeedback/EventFeedbackCacheKeys';
import type {EventFeedbackData, EventFeedbackReport, EventFeedbackSelectionData} from '#src/Structs/ControllerStructs';

/**
 * Hook that exposes discrete actions for updating React Query caches after the user's event feedback
 * changes. No local state -- just named functions that transform the cache. The event feedback
 * mutation hook calls these; components do not.
 */
export const useEventFeedbackCacheReducer = () => {
  const queryClient = useQueryClient();

  /**
   * Record submitted (created or edited) feedback: patch the event's feedback report and mark the
   * event in the event list. Swiftarr answers 201 with no body, so both come from what was submitted.
   * Events without a `uid` cannot be filed, so the feedback always carries one.
   */
  const submitFeedback = useCallback(
    (data: EventFeedbackData) => {
      const eventUID = data.eventUID;
      if (!eventUID) {
        return;
      }
      const submittedAt = new Date().toISOString();
      queryClient.setQueriesData<EventFeedbackReport>({queryKey: [getEventFeedbackByUidEndpoint(eventUID)]}, oldData =>
        withSubmittedFeedback(oldData, data, submittedAt),
      );
      queryClient.setQueriesData<EventFeedbackSelectionData>({queryKey: [EVENT_FEEDBACK_EVENTLIST_ENDPOINT]}, oldData =>
        withFeedbackListed(oldData, eventUID),
      );
    },
    [queryClient],
  );

  return {submitFeedback};
};
