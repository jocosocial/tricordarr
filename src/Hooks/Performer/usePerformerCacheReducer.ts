import {type InfiniteData, useQueryClient} from '@tanstack/react-query';
import {useCallback} from 'react';

import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {useEventCacheReducer} from '#src/Hooks/Events/useEventCacheReducer';
import {
  EMPTY_PERFORMER,
  removePerformerFromPages,
  upsertPerformerInPages,
} from '#src/Libraries/Performer/PerformerCacheReduction';
import {
  getPerformerEndpoint,
  isPerformerDetailEndpoint,
  PERFORMER_LIST_ENDPOINTS,
  PERFORMER_OFFICIAL_ENDPOINT,
  PERFORMER_SELF_ENDPOINT,
  PERFORMER_SHADOW_ENDPOINT,
} from '#src/Queries/Performer/PerformerCacheKeys';
import type {
  EventData,
  PerformerData,
  PerformerHeaderData,
  PerformerResponseData,
} from '#src/Structs/ControllerStructs';

/** Ascending start-time comparator so a newly linked event lands in schedule order on the performer page. */
const byStartTimeComparator = (a: EventData, b: EventData) =>
  new Date(a.startTime).getTime() - new Date(b.startTime).getTime();

const listKeyForHeader = (header: PerformerHeaderData) =>
  header.isOfficialPerformer ? PERFORMER_OFFICIAL_ENDPOINT : PERFORMER_SHADOW_ENDPOINT;

/**
 * True for the search-scoped copies of a performer list cache. Query keys are
 * [endpoint, queryParams, ...extra], and the performer search screen adds a
 * `search` queryParam, so a prefix match on the endpoint also finds those. We
 * must not splice a performer into results it may not match; those caches are
 * transient (SearchBarBase evicts them on unmount) and the server owns them.
 */
const isSearchScopedListKey = (queryKey: readonly unknown[]) => {
  const queryParams = queryKey[1];
  if (typeof queryParams !== 'object' || queryParams === null) {
    return false;
  }
  const {search} = queryParams as {search?: unknown};
  return typeof search === 'string' && search !== '';
};

/**
 * Hook that exposes discrete actions for optimistically updating React Query
 * caches after performer mutations, whether of the user's own profile or of
 * any performer by TwitarrTeam. Each action calls
 * setQueryData / setQueriesData and always returns new objects so React
 * Query detects the change and triggers re-renders.
 */
export const usePerformerCacheReducer = () => {
  const queryClient = useQueryClient();
  const {queryKeyExtraData} = useSwiftarrQueryClient();
  const {removePerformerFromEvent, upsertPerformerInEvent} = useEventCacheReducer();

  const performerDetailQueryKey = useCallback(
    (performerID: string) => [getPerformerEndpoint(performerID), undefined, ...queryKeyExtraData],
    [queryKeyExtraData],
  );

  const performerSelfQueryKey = useCallback(
    () => [PERFORMER_SELF_ENDPOINT, undefined, ...queryKeyExtraData],
    [queryKeyExtraData],
  );

  /**
   * Evict a performer's detail cache, and empty `/performer/self` when it is the user's own profile, as the server then
   * answers. TwitarrTeam can delete anyone's, which must leave the user's own alone. A detail that a screen still shows is only marked stale: evicting
   * it would make that screen fetch the deleted performer and report an error while the app navigates away.
   */
  const removePerformerDetail = useCallback(
    (performerID: string | undefined) => {
      const self = queryClient.getQueryData<PerformerData>(performerSelfQueryKey());
      if (performerID && self?.header.id === performerID) {
        queryClient.setQueryData<PerformerData>(performerSelfQueryKey(), EMPTY_PERFORMER);
      }
      if (performerID) {
        const queryKey = performerDetailQueryKey(performerID);
        queryClient.removeQueries({queryKey, type: 'inactive'});
        void queryClient.invalidateQueries({queryKey, refetchType: 'none'});
      }
    },
    [queryClient, performerSelfQueryKey, performerDetailQueryKey],
  );

  /**
   * Put a performer header in its place in the official or shadow list cache
   * matching `header.isOfficialPerformer`.
   */
  const upsertPerformerInLists = useCallback(
    (header: PerformerHeaderData) => {
      const listKey = listKeyForHeader(header);
      for (const query of queryClient.getQueryCache().findAll({queryKey: [listKey]})) {
        if (isSearchScopedListKey(query.queryKey)) {
          continue;
        }
        queryClient.setQueryData<InfiniteData<PerformerResponseData>>(query.queryKey, oldData =>
          oldData ? upsertPerformerInPages(oldData, header) : oldData,
        );
      }
    },
    [queryClient],
  );

  /** Remove a performer (by id) from both the official and shadow list caches. */
  const removePerformerFromLists = useCallback(
    (performerID: string | undefined) => {
      if (!performerID) {
        return;
      }
      for (const listKey of PERFORMER_LIST_ENDPOINTS) {
        queryClient.setQueriesData<InfiniteData<PerformerResponseData>>({queryKey: [listKey]}, oldData =>
          oldData ? removePerformerFromPages(oldData, performerID) : oldData,
        );
      }
    },
    [queryClient],
  );

  /**
   * Apply `updater` to every `/performer/*` detail cache (including `/performer/self`) that holds
   * the given performer. List caches hold PerformerResponseData, not PerformerData, so
   * `isPerformerDetailEndpoint` skips them.
   */
  const updatePerformerDetails = useCallback(
    (performerID: string, updater: (performer: PerformerData) => PerformerData) => {
      for (const query of queryClient.getQueryCache().findAll({
        predicate: q => typeof q.queryKey[0] === 'string' && isPerformerDetailEndpoint(q.queryKey[0]),
      })) {
        queryClient.setQueryData<PerformerData>(query.queryKey, oldData => {
          if (!oldData || oldData.header.id !== performerID) {
            return oldData;
          }
          return updater(oldData);
        });
      }
    },
    [queryClient],
  );

  /**
   * Apply a create/update mutation's response everywhere a performer can be
   * cached: its own detail entries, the official/shadow list it belongs to,
   * and the `performers` array of every event it's attached to. Consolidated
   * here so callers can't apply the response to some caches but not others.
   * `/performer/self` changes only if it already holds this performer.
   */
  const upsertPerformer = useCallback(
    (performer: PerformerData) => {
      if (performer.header.id) {
        queryClient.setQueryData<PerformerData>(performerDetailQueryKey(performer.header.id), performer);
        updatePerformerDetails(performer.header.id, () => performer);
      }
      upsertPerformerInLists(performer.header);
      performer.events.forEach(event => upsertPerformerInEvent(event.eventID, performer.header));
    },
    [queryClient, performerDetailQueryKey, updatePerformerDetails, upsertPerformerInLists, upsertPerformerInEvent],
  );

  /** `upsertPerformer` for the user's own profile, which also becomes `/performer/self` when it was just created. */
  const upsertSelfPerformer = useCallback(
    (performer: PerformerData) => {
      queryClient.setQueryData<PerformerData>(performerSelfQueryKey(), performer);
      upsertPerformer(performer);
    },
    [queryClient, performerSelfQueryKey, upsertPerformer],
  );

  /**
   * Remove a deleted performer everywhere it can be cached: its own detail
   * entries, the official/shadow list it belonged to, and the `performers`
   * array of every event it was attached to. Consolidated here so callers
   * can't forget one of the caches the delete implicitly affects.
   */
  const deletePerformer = useCallback(
    (performer: PerformerData) => {
      removePerformerDetail(performer.header.id);
      removePerformerFromLists(performer.header.id);
      performer.events.forEach(event => removePerformerFromEvent(event.eventID, performer.header.id));
    },
    [removePerformerDetail, removePerformerFromLists, removePerformerFromEvent],
  );

  /**
   * Apply a TwitarrTeam manual link: add the performer to the event's `performers` list and the
   * event to the performer's `events` list, wherever either is cached.
   */
  const linkPerformerToEvent = useCallback(
    (header: PerformerHeaderData, event: EventData) => {
      if (!header.id) {
        return;
      }
      upsertPerformerInEvent(event.eventID, header);
      updatePerformerDetails(header.id, performer =>
        performer.events.some(e => e.eventID === event.eventID)
          ? performer
          : {...performer, events: [...performer.events, event].sort(byStartTimeComparator)},
      );
    },
    [upsertPerformerInEvent, updatePerformerDetails],
  );

  /**
   * Apply a TwitarrTeam unlink: remove the performer from the event's `performers` list and the
   * event from the performer's `events` list, wherever either is cached.
   */
  const unlinkPerformerFromEvent = useCallback(
    (performerID: string, eventID: string) => {
      removePerformerFromEvent(eventID, performerID);
      updatePerformerDetails(performerID, performer => ({
        ...performer,
        events: performer.events.filter(e => e.eventID !== eventID),
      }));
    },
    [removePerformerFromEvent, updatePerformerDetails],
  );

  return {
    deletePerformer,
    linkPerformerToEvent,
    unlinkPerformerFromEvent,
    upsertPerformer,
    upsertSelfPerformer,
  };
};
