import {useQueryClient} from '@tanstack/react-query';

import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {useEventCacheReducer} from '#src/Hooks/Events/useEventCacheReducer';
import {fetchSchedIcs, fetchSchedSessions} from '#src/Libraries/Admin/SchedClient';
import {
  ADMIN_SCHEDULE_VERIFY_ENDPOINT,
  getScheduleDifferenceCacheKeys,
  getScheduleLogCacheKeys,
} from '#src/Queries/Admin/AdminCacheKeys';
import {EVENT_LIST_ENDPOINT, getEventCacheKeys} from '#src/Queries/Events/EventCacheKeys';
import {useTokenAuthMutation} from '#src/Queries/TokenAuthMutation';
import type {EventsUpdateData, EventUpdateDifferenceData} from '#src/Structs/AdminControllerStructs';
import type {ScheduleChangeApplyQuery} from '#src/Structs/QueryStructs';

export const useScheduleUploadMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const queryClient = useQueryClient();

  const mutationFn = async (data: EventsUpdateData) => {
    return await apiPost('/admin/schedule/update', data);
  };

  return useTokenAuthMutation(mutationFn, {
    // Admin screens: exempt from the reducer pattern (rule 7.1), so success invalidates.
    onSuccess: () => {
      // The upload only stages the .ics data; the server computes the diff shown by
      // /admin/schedule/verify separately, so there's no local data to apply -- refetch it.
      getScheduleDifferenceCacheKeys().forEach(key => queryClient.invalidateQueries({queryKey: key}));
    },
  });
};

/**
 * Stages a schedule from a pasted sched.com session export (`POST /admin/schedule/upload`). Like the
 * ICS upload it replaces whatever was staged before, and the diff is read from verify afterwards.
 */
export const useSchedSessionUploadMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const queryClient = useQueryClient();

  const mutationFn = async (sessions: unknown[]) => {
    return await apiPost<void, unknown[]>('/admin/schedule/upload', sessions);
  };

  return useTokenAuthMutation(mutationFn, {
    // Admin screens: exempt from the reducer pattern (rule 7.1), so success invalidates.
    onSuccess: () => {
      // Staging returns no diff; the server computes it for /admin/schedule/verify, so refetch it.
      getScheduleDifferenceCacheKeys().forEach(key => queryClient.invalidateQueries({queryKey: key}));
    },
  });
};

/**
 * Has the server pull the schedule from the Sched API and stage it (`POST /admin/schedule/fetch`),
 * as if it had been uploaded. Nothing is applied until the admin verifies and applies it.
 */
export const useSchedSessionFetchMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const queryClient = useQueryClient();

  const mutationFn = async () => {
    return await apiPost('/admin/schedule/fetch');
  };

  return useTokenAuthMutation(mutationFn, {
    // Admin screens: exempt from the reducer pattern (rule 7.1), so success invalidates.
    onSuccess: () => {
      // Staging returns no diff; the server computes it for /admin/schedule/verify, so refetch it.
      getScheduleDifferenceCacheKeys().forEach(key => queryClient.invalidateQueries({queryKey: key}));
    },
  });
};

/**
 * Relays the schedule through this device: fetches the sessions from the Sched API with the admin's
 * stored key, then stages them on the server (`POST /admin/schedule/upload`). For a ship network where
 * the server cannot reach sched.com but this device can. A Sched failure surfaces through the usual
 * mutation error snackbar with a message that never contains the key or the request URL.
 */
export const useSchedSessionRelayMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const queryClient = useQueryClient();

  const mutationFn = async ({baseUrl, apiKey}: {baseUrl: string; apiKey: string}) => {
    const sessions = await fetchSchedSessions({baseUrl, apiKey});
    return await apiPost<void, unknown[]>('/admin/schedule/upload', sessions);
  };

  return useTokenAuthMutation(mutationFn, {
    // Admin screens: exempt from the reducer pattern (rule 7.1), so success invalidates.
    onSuccess: () => {
      // Staging returns no diff; the server computes it for /admin/schedule/verify, so refetch it.
      getScheduleDifferenceCacheKeys().forEach(key => queryClient.invalidateQueries({queryKey: key}));
    },
  });
};

/**
 * Relays the schedule's iCalendar file through this device: downloads `all.ics` from the Sched site
 * (no API key needed) and stages it on the server (`POST /admin/schedule/update`), instead of the admin
 * pasting the file.
 *
 * @deprecated Sched serves `all.ics` behind a Cloudflare security challenge that a plain HTTP request cannot
 * pass (it answers 403 with a "Security verification" page, whatever the User-Agent), so this never gets the
 * file. Nothing uses it. Without an API key, download the `.ics` in a browser and use the Upload ICS file
 * picker on the Manage Schedule screen. The Sched API endpoints (`/api/...`) are not challenged, which is why
 * `useSchedSessionRelayMutation` works.
 */
export const useSchedIcsRelayMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const queryClient = useQueryClient();

  const mutationFn = async ({baseUrl}: {baseUrl: string}) => {
    const schedule = await fetchSchedIcs({baseUrl});
    const data: EventsUpdateData = {schedule};
    return await apiPost('/admin/schedule/update', data);
  };

  return useTokenAuthMutation(mutationFn, {
    // Admin screens: exempt from the reducer pattern (rule 7.1), so success invalidates.
    onSuccess: () => {
      // Staging returns no diff; the server computes it for /admin/schedule/verify, so refetch it.
      getScheduleDifferenceCacheKeys().forEach(key => queryClient.invalidateQueries({queryKey: key}));
    },
  });
};

export interface ScheduleApplyProps {
  forumPosts?: boolean;
  processDeletes?: boolean;
}

export const useScheduleApplyMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const queryClient = useQueryClient();
  const {removeEvent, updateEvent} = useEventCacheReducer();

  const mutationFn = async ({forumPosts, processDeletes}: ScheduleApplyProps) => {
    const params: ScheduleChangeApplyQuery = {
      ...(forumPosts && {forumPosts: true}),
      ...(processDeletes && {processDeletes: true}),
    };
    return await apiPost('/admin/schedule/update/apply', undefined, {params});
  };

  return useTokenAuthMutation(mutationFn, {
    // Admin screens: exempt from the reducer pattern (rule 7.1), so success invalidates.
    onSuccess: () => {
      // The diff being applied is already sitting in the /admin/schedule/verify cache (the
      // admin had to fetch it to see what they were approving), so mutate the /events caches
      // directly with it instead of blindly invalidating everything.
      const diff = queryClient.getQueriesData<EventUpdateDifferenceData>({
        queryKey: [ADMIN_SCHEDULE_VERIFY_ENDPOINT],
      })[0]?.[1];

      if (diff) {
        // Deletions and pure content edits don't change which filtered/paginated /events
        // query an event belongs to, so they can always be applied locally.
        diff.deletedEvents.forEach(event => removeEvent(event.eventID));
        diff.minorChangeEvents.forEach(updateEvent);

        // Created events, and events whose time or location changed, may move into or out of
        // cruiseday/location-filtered /events queries in ways we can't safely reconstruct
        // client-side -- fall back to invalidation for just those.
        if (diff.createdEvents.length || diff.timeChangeEvents.length || diff.locationChangeEvents.length) {
          void queryClient.invalidateQueries({queryKey: [EVENT_LIST_ENDPOINT]});
        }
      } else {
        void queryClient.invalidateQueries({queryKey: [EVENT_LIST_ENDPOINT]});
      }

      // The applied diff is now stale and a new log entry exists -- these aren't Event
      // caches, they're the diff/log views themselves, so they still need a refetch.
      getScheduleDifferenceCacheKeys()
        .concat(getScheduleLogCacheKeys())
        .forEach(key => queryClient.invalidateQueries({queryKey: key}));
    },
  });
};

export const useScheduleReloadMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const queryClient = useQueryClient();

  const mutationFn = async () => {
    return await apiPost('/admin/schedule/reload');
  };

  return useTokenAuthMutation(mutationFn, {
    // Admin screens: exempt from the reducer pattern (rule 7.1), so success invalidates.
    onSuccess: () => {
      // Reload re-syncs the entire schedule from Sched with no diff returned, so there's
      // nothing for the reducer to apply locally -- a full refetch is the only option.
      getScheduleLogCacheKeys()
        .concat(getEventCacheKeys())
        .forEach(key => queryClient.invalidateQueries({queryKey: key}));
    },
  });
};
