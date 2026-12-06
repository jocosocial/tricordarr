import type {QueryKey} from '@tanstack/react-query';

/** Endpoint, and so cache key prefix, of the list of events the user can give feedback on. */
export const EVENT_FEEDBACK_EVENTLIST_ENDPOINT = '/feedback/eventlist';

/** Endpoint of the current user's feedback for an event, looked up by the event's Sched ICS UID. */
export const getEventFeedbackByUidEndpoint = (eventUID: string): string =>
  `/feedback/uid/${encodeURIComponent(eventUID)}`;

/** Endpoint of the current user's feedback for an event, looked up by the Twitarr event ID. */
export const getEventFeedbackByIdEndpoint = (eventID: string): string => `/feedback/id/${eventID}`;

/**
 * React Query keys to invalidate for the user's event feedback. Invalidation is an escape hatch for
 * rollback and desync only: a submitted form goes through `useEventFeedbackCacheReducer`.
 *
 * @param eventUID When set, also includes that event's feedback.
 */
export const getEventFeedbackCacheKeys = ({eventUID}: {eventUID?: string} = {}): QueryKey[] => {
  const keys: QueryKey[] = [[EVENT_FEEDBACK_EVENTLIST_ENDPOINT]];
  if (eventUID) {
    keys.push([getEventFeedbackByUidEndpoint(eventUID)]);
  }
  return keys;
};
