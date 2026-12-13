import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {useEventCacheReducer} from '#src/Hooks/Events/useEventCacheReducer';
import {EVENT_PHOTOGRAPHER_REPORT_DOWNLOAD_ENDPOINT} from '#src/Queries/Events/EventCacheKeys';
import {useTokenAuthMutation} from '#src/Queries/TokenAuthMutation';
import type {EventData, UserHeader} from '#src/Structs/ControllerStructs';
import type {PhotographerReportDownloadQuery} from '#src/Structs/QueryStructs';

interface EventPhotographerMutationProps {
  /** The full event as the caller holds it: the reducer needs it to move the event between lists. */
  event: EventData;
  /** The user's own header, so the optimistic update can put them in the event's photographers list. */
  selfHeader: UserHeader | undefined;
  action: 'create' | 'delete';
}

/**
 * Mark or unmark the current user as photographing an event. Optimistically updates the cache in
 * onMutate and rolls back (plus invalidates) in onError, so the rollback survives the calling menu
 * item unmounting mid-request.
 */
export const useEventPhotographerMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const {updatePhotographer, invalidateEvent} = useEventCacheReducer();

  const queryHandler = async ({event, action}: EventPhotographerMutationProps) => {
    const endpoint = action === 'create' ? 'photographer' : 'photographer/remove';
    return await apiPost(`/events/${event.eventID}/${endpoint}`);
  };

  return useTokenAuthMutation(queryHandler, {
    onMutate: ({event, selfHeader, action}) => {
      updatePhotographer(event, action === 'create', selfHeader);
    },
    onError: (_error, {event, selfHeader, action}) => {
      updatePhotographer(event, action !== 'create', selfHeader);
      void invalidateEvent(event.eventID);
    },
  });
};

interface EventNeedsPhotographerMutationProps {
  /** The full event as the caller holds it: the reducer needs it to move the event between lists. */
  event: EventData;
  action: 'create' | 'delete';
}

/**
 * Set or clear an event's needs-photographer flag. Optimistically updates the cache in onMutate and
 * rolls back (plus invalidates) in onError, so the rollback survives the calling menu item
 * unmounting mid-request.
 */
export const useEventNeedsPhotographerMutation = () => {
  const {apiPost, apiDelete} = useSwiftarrQueryClient();
  const {updateNeedsPhotographer, invalidateEvent} = useEventCacheReducer();

  const queryHandler = async ({event, action}: EventNeedsPhotographerMutationProps) => {
    if (action === 'delete') {
      return await apiDelete(`/events/${event.eventID}/needsphotographer`);
    }
    return await apiPost(`/events/${event.eventID}/needsphotographer`);
  };

  return useTokenAuthMutation(queryHandler, {
    onMutate: ({event, action}) => {
      updateNeedsPhotographer(event, action === 'create');
    },
    onError: (_error, {event, action}) => {
      updateNeedsPhotographer(event, action !== 'create');
      void invalidateEvent(event.eventID);
    },
  });
};

/**
 * Fetches the entire photography-coverage report as CSV from
 * `GET /api/v3/events/photographerreport/download`. Not paginated: the CSV holds every row
 * matching the optional cruise day filter.
 *
 * Uses ServerQueryClient (base URL `/api/v3`, bearer token) rather than PublicQueryClient,
 * because this is the token-auth API route. The Site UI has a cookie-session twin at the same
 * path without the `/api/v3` prefix; that one is not for us.
 *
 * @param cruiseDay Embarkation day is day 1. Omit for the whole cruise.
 */
export const useEventPhotographerReportDownloadMutation = () => {
  const {ServerQueryClient} = useSwiftarrQueryClient();

  const queryHandler = async (cruiseDay?: number) => {
    const response = await ServerQueryClient.get<string>(EVENT_PHOTOGRAPHER_REPORT_DOWNLOAD_ENDPOINT, {
      responseType: 'text',
      headers: {Accept: 'text/csv'},
      params: cruiseDay ? ({cruiseday: cruiseDay} satisfies PhotographerReportDownloadQuery) : undefined,
    });
    return response.data;
  };

  return useTokenAuthMutation(queryHandler);
};
