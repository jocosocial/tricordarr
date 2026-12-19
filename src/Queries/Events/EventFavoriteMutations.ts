import {useQueryClient} from '@tanstack/react-query';

import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {useEventCacheReducer} from '#src/Hooks/Events/useEventCacheReducer';
import {getNotificationCacheKeys} from '#src/Queries/Alert/NotificationCacheKeys';
import {useTokenAuthMutation} from '#src/Queries/TokenAuthMutation';
import type {EventData} from '#src/Structs/ControllerStructs';

interface EventFavoriteMutationProps {
  /** The full event as the caller holds it: the reducer needs it to insert into day planner caches. */
  event: EventData;
  action: 'favorite' | 'unfavorite';
}

/**
 * Favorite or unfavorite an event. Swiftarr returns no body, so the hook optimistically flips the
 * cache in onMutate and rolls back (plus invalidates) in onError, as `useFezFavoriteMutation` does.
 * Living on the hook rather than in per-call callbacks means the rollback still runs if the calling
 * card unmounts mid-request (unfavoriting removes the row from the day planner).
 */
export const useEventFavoriteMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const queryClient = useQueryClient();
  const {updateFavorite, invalidateEvent} = useEventCacheReducer();

  const queryHandler = async ({event, action}: EventFavoriteMutationProps) => {
    // We don't do the same [/favorite, /unfavorite] endpoints like we do for users.
    const endpoint = action === 'favorite' ? 'favorite' : 'favorite/remove';
    return await apiPost(`/events/${event.eventID}/${endpoint}`);
  };

  return useTokenAuthMutation(queryHandler, {
    onMutate: ({event, action}) => {
      updateFavorite(event, action === 'favorite');
    },
    onSuccess: async () => {
      // Server-derived aggregate (rule 7.1): the next-event and countdown state in the notification
      // data depends on the user's favorites and cannot be computed locally.
      await Promise.all(getNotificationCacheKeys().map(key => queryClient.invalidateQueries({queryKey: key})));
    },
    onError: (_error, {event, action}) => {
      updateFavorite(event, action !== 'favorite');
      void invalidateEvent(event.eventID);
    },
  });
};
