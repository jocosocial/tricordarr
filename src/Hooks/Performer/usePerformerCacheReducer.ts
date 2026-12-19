import {type InfiniteData, useQueryClient} from '@tanstack/react-query';
import {useCallback} from 'react';

import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {useEventCacheReducer} from '#src/Hooks/Events/useEventCacheReducer';
import {
  adjustPaginatorTotal,
  filterItemsFromPages,
  findInPages,
  type PageItemAccessor,
  sortedInsertIntoPages,
} from '#src/Libraries/CacheReduction';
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

/** Accessor for PerformerResponseData pages (performers is required). */
const performerListAccessor: PageItemAccessor<PerformerResponseData, PerformerHeaderData> = {
  get: page => page.performers,
  set: (page, items) => ({...page, performers: items}),
};

/**
 * Remove a performer from every page of a list cache and lower the paginator total by the number of
 * rows actually removed.
 */
const removePerformerFromPages = (
  data: InfiniteData<PerformerResponseData>,
  performerID: string,
): InfiniteData<PerformerResponseData> => {
  const filtered = filterItemsFromPages(data, performerListAccessor, p => p.id !== performerID);
  const countRows = (d: InfiniteData<PerformerResponseData>) =>
    d.pages.reduce((sum, page) => sum + page.performers.length, 0);
  return adjustPaginatorTotal(filtered, countRows(filtered) - countRows(data));
};

/** Ascending comparator matching the server's alphabetical-by-name list order. */
const byNameComparator = (a: PerformerHeaderData, b: PerformerHeaderData) => a.name.localeCompare(b.name);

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
 * caches after performer mutations (self-service create/edit/delete of a
 * Shadow Event Organizer's performer profile). Each action calls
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
   * Seed the `/performer/self` cache and (when the performer has an id, i.e.
   * it's not a brand-new never-fetched-by-id record) the `/performer/{id}`
   * cache with a complete PerformerData the caller already has in hand
   * (typically the response of a create/update mutation).
   */
  const setPerformerDetail = useCallback(
    (performer: PerformerData) => {
      queryClient.setQueryData<PerformerData>(performerSelfQueryKey(), performer);
      if (performer.header.id) {
        queryClient.setQueryData<PerformerData>(performerDetailQueryKey(performer.header.id), performer);
      }
    },
    [queryClient, performerSelfQueryKey, performerDetailQueryKey],
  );

  /** Evict the `/performer/self` and `/performer/{performerID}` detail caches. */
  const removePerformerDetail = useCallback(
    (performerID: string | undefined) => {
      queryClient.removeQueries({queryKey: performerSelfQueryKey()});
      if (performerID) {
        queryClient.removeQueries({queryKey: performerDetailQueryKey(performerID)});
      }
    },
    [queryClient, performerSelfQueryKey, performerDetailQueryKey],
  );

  /**
   * Insert (or find-update-reinsert) a performer header in sorted position in
   * the official or shadow list cache matching `header.isOfficialPerformer`.
   */
  const upsertPerformerInLists = useCallback(
    (header: PerformerHeaderData) => {
      const listKey = listKeyForHeader(header);
      for (const query of queryClient.getQueryCache().findAll({queryKey: [listKey]})) {
        if (isSearchScopedListKey(query.queryKey)) {
          continue;
        }
        queryClient.setQueryData<InfiniteData<PerformerResponseData>>(query.queryKey, oldData => {
          if (!oldData) {
            return oldData;
          }
          const existing = findInPages(oldData, performerListAccessor, p => p.id === header.id);
          const withoutExisting = existing
            ? filterItemsFromPages(oldData, performerListAccessor, p => p.id !== header.id)
            : oldData;
          const inserted = sortedInsertIntoPages(withoutExisting, performerListAccessor, header, byNameComparator);
          // A re-insert of a performer the list already held leaves the total alone; a new row grows it.
          return existing ? inserted : adjustPaginatorTotal(inserted, 1);
        });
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
   * Apply a create/update mutation's response everywhere a performer can be
   * cached: its own detail entries, the official/shadow list it belongs to,
   * and the `performers` array of every event it's attached to. Consolidated
   * here so callers can't apply the response to some caches but not others.
   */
  const upsertPerformer = useCallback(
    (performer: PerformerData) => {
      setPerformerDetail(performer);
      upsertPerformerInLists(performer.header);
      performer.events.forEach(event => upsertPerformerInEvent(event.eventID, performer.header));
    },
    [setPerformerDetail, upsertPerformerInLists, upsertPerformerInEvent],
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
  };
};
