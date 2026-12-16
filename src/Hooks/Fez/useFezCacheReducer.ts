import {type InfiniteData, type InvalidateQueryFilters, useQueryClient} from '@tanstack/react-query';
import {useCallback} from 'react';
import {v4 as uuidv4} from 'uuid';

import {useConfig} from '#src/Context/Contexts/ConfigContext';
import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import type {ContentModerationStatus} from '#src/Enums/ContentModerationStatus';
import type {FezType} from '#src/Enums/FezType';
import {FezTypeHelpers} from '#src/Helpers/Enums/FezTypeHelpers';
import {useCalcCruiseDayTime} from '#src/Hooks/Time/useCalcCruiseDayTime';
import {
  cancelQueriesWithData,
  filterItemsFromPages,
  findInPages,
  moveItemToEdge,
  sortedInsertIntoPages,
  sortItemsInPages,
  updateItemsInPages,
} from '#src/Libraries/CacheReduction';
import {swiftTimestampToISO} from '#src/Libraries/DateTime';
import {
  fezListAccessor,
  insertFezAtStart,
  insertFezSorted,
  joinedSortComparator,
  listParamsAreFavoritesOnly,
  listParamsIncludeFez,
  listParamsIncludeFezType,
  removeFezFromPages,
  startTimeAscComparator,
  withFezPostContent,
  withFezPostReactions,
  withoutFezParticipant,
  withoutFezPost,
} from '#src/Libraries/Fez/FezCacheReduction';
import {publicFezField, publicFezPostImage, publicFezPostText} from '#src/Libraries/Moderation/Content';
import {cancelContentNotification} from '#src/Libraries/Notifications/Content';
import {withUserReaction} from '#src/Libraries/Reactions/ReactionCacheReduction';
import {applyAppendedPostCounts, applyMarkReadCounts, postReadCountsUnchanged} from '#src/Libraries/UnreadCounts';
import {
  FEZ_FAVORITE_FILTERABLE_ENDPOINTS,
  FEZ_FORMER_ENDPOINT,
  FEZ_JOINED_ENDPOINT,
  FEZ_LIST_ENDPOINTS,
  FEZ_NON_JOINED_LIST_ENDPOINTS,
  FEZ_OPEN_ENDPOINT,
  FEZ_OWNER_ENDPOINT,
  getFezEndpoint,
  getFezListCacheKeys,
} from '#src/Queries/Fez/FezCacheKeys';
import {getFezModerationEndpoint} from '#src/Queries/Moderation/ModerationCacheKeys';
import type {
  FezData,
  FezEditLogData,
  FezListData,
  FezModerationData,
  FezPostData,
  ReactionData,
  UserHeader,
} from '#src/Structs/ControllerStructs';

const fezListKeyPrefixes = FEZ_LIST_ENDPOINTS;
const otherListKeyPrefixes = FEZ_NON_JOINED_LIST_ENDPOINTS;
const favoriteFilterableKeyPrefixes = FEZ_FAVORITE_FILTERABLE_ENDPOINTS;

/**
 * Hook that exposes discrete actions for optimistically updating React Query
 * caches after fez mutations (Seamail, LFG, PersonalEvent). Each action calls
 * setQueryData / setQueriesData and always returns new objects so React Query
 * detects the change and triggers re-renders.
 */
export const useFezCacheReducer = () => {
  const queryClient = useQueryClient();
  const {appConfig} = useConfig();
  const calcDayTime = useCalcCruiseDayTime();
  const {queryKeyExtraData} = useSwiftarrQueryClient();

  /** Matches the real cache key useFezQuery builds for the single-fez detail query. */
  const fezDetailQueryKey = useCallback(
    (fezID: string) => [getFezEndpoint(fezID), undefined, ...queryKeyExtraData],
    [queryKeyExtraData],
  );

  /**
   * Seed the single-fez detail cache from a FezData already in hand (e.g. a list item), so the
   * detail screen renders instantly instead of spinning on a redundant fetch. Only seeds when the
   * cache is empty - list data is missing `members.posts` (and sometimes `members` entirely), so
   * an existing, fuller cache entry must never be overwritten with it. `useFezQuery`'s default
   * `refetchOnMount: 'always'` still runs afterward to fill in the missing fields.
   */
  const primeFezDetail = useCallback(
    (fez: FezData) => {
      queryClient.setQueryData<InfiniteData<FezData>>(fezDetailQueryKey(fez.fezID), oldData =>
        oldData ? oldData : {pages: [fez], pageParams: [undefined]},
      );
    },
    [queryClient, fezDetailQueryKey],
  );

  /**
   * Update a FezData entry (matched by fezID) across all four list endpoint
   * caches. The updater is only applied when the entry exists in a given cache;
   * missing entries are silently skipped.
   */
  const updateFezInAllListCaches = useCallback(
    (fezID: string, updater: (entry: FezData) => FezData) => {
      const idUpdater = (entry: FezData) => (entry.fezID === fezID ? updater(entry) : entry);
      for (const keyPrefix of fezListKeyPrefixes) {
        queryClient.setQueriesData<InfiniteData<FezListData>>({queryKey: [keyPrefix]}, oldData =>
          oldData ? updateItemsInPages(oldData, fezListAccessor, idUpdater) : oldData,
        );
      }
    },
    [queryClient],
  );

  /**
   * Like updateFezInAllListCaches but moves the updated item to the top of
   * /fez/joined (sorted by updatedAt descending). Other list caches get an
   * in-place update only. Use for mutations that change lastModificationTime.
   */
  const updateFezInListCachesWithReorder = useCallback(
    (fezID: string, updater: (entry: FezData) => FezData) => {
      const matchesFez = (f: FezData) => f.fezID === fezID;

      queryClient.setQueriesData<InfiniteData<FezListData>>({queryKey: [FEZ_JOINED_ENDPOINT]}, oldData => {
        if (!oldData) return oldData;
        const existing = findInPages(oldData, fezListAccessor, matchesFez);
        if (!existing) return oldData;
        return moveItemToEdge(oldData, fezListAccessor, matchesFez, updater(existing), 'start');
      });

      const idUpdater = (entry: FezData) => (entry.fezID === fezID ? updater(entry) : entry);
      for (const keyPrefix of otherListKeyPrefixes) {
        queryClient.setQueriesData<InfiniteData<FezListData>>({queryKey: [keyPrefix]}, oldData =>
          oldData ? updateItemsInPages(oldData, fezListAccessor, idUpdater) : oldData,
        );
      }
    },
    [queryClient],
  );

  /**
   * Update the FezData in the detail cache (InfiniteData<FezData> keyed by /fez/{fezID}).
   * The updater receives the first page (which is the FezData for detail queries).
   */
  const updateFezDetailCache = useCallback(
    (fezID: string, updater: (fez: FezData) => FezData) => {
      queryClient.setQueriesData<InfiniteData<FezData>>({queryKey: [getFezEndpoint(fezID)]}, oldData => {
        if (!oldData) {
          return oldData;
        }
        return {
          ...oldData,
          pages: oldData.pages.map(page => updater(page)),
        };
      });
    },
    [queryClient],
  );

  const computeCruiseDay = useCallback(
    (startTime: string | undefined): number | undefined => {
      if (!startTime) return undefined;
      try {
        return calcDayTime(new Date(startTime)).cruiseDay;
      } catch {
        return undefined;
      }
    },
    [calcDayTime],
  );

  /**
   * Handles membership transitions that require moving a fez between list endpoints
   * rather than only updating in-place. LFG join/leave moves between /fez/open and
   * /fez/joined. Private-event leave removes the fez from all lists. Private-event
   * and seamail join insert into matching /fez/joined caches when the fez is new
   * to this user (e.g. addedTo socket events).
   */
  const updateMembershipInListCaches = useCallback(
    (fezID: string, updatedFez: FezData, action?: 'join' | 'unjoin'): {removeDetail: boolean} => {
      const isMember = !!updatedFez.members;
      const isLfg = FezTypeHelpers.isLFGType(updatedFez.fezType);
      const isPrivateEvent = FezTypeHelpers.isPrivateEventType(updatedFez.fezType);
      const fezCruiseDay = computeCruiseDay(updatedFez.startTime);
      const isJoinAction = action === 'join';
      const isUnjoinAction = action === 'unjoin';

      const shouldInsertIntoQuery = (query: {queryKey: readonly unknown[]}) => {
        const params = query.queryKey[1] as Record<string, unknown> | undefined;
        // A favorites-only cache must not receive a fez the user hasn't favorited.
        const favoriteMatch = !listParamsAreFavoritesOnly(params) || !!updatedFez.members?.isFavorite;
        return listParamsIncludeFez(params, updatedFez, fezCruiseDay) && favoriteMatch;
      };

      // LFG join: move from /fez/open to /fez/joined, preserving endpoint sort behavior.
      if (isLfg && (isJoinAction || (isMember && !isUnjoinAction))) {
        queryClient.setQueriesData<InfiniteData<FezListData>>({queryKey: [FEZ_OPEN_ENDPOINT]}, oldData =>
          oldData ? removeFezFromPages(oldData, fezID) : oldData,
        );
        queryClient.setQueriesData<InfiniteData<FezListData>>(
          {queryKey: [FEZ_JOINED_ENDPOINT], predicate: shouldInsertIntoQuery},
          oldData => {
            if (!oldData) return oldData;
            const withoutFez = removeFezFromPages(oldData, fezID);
            const inserted = insertFezAtStart(withoutFez, updatedFez);
            return sortItemsInPages(inserted, fezListAccessor, joinedSortComparator);
          },
        );

        const idUpdater = (entry: FezData) => (entry.fezID === fezID ? updatedFez : entry);
        for (const keyPrefix of [FEZ_OWNER_ENDPOINT, FEZ_FORMER_ENDPOINT] as const) {
          queryClient.setQueriesData<InfiniteData<FezListData>>({queryKey: [keyPrefix]}, oldData =>
            oldData ? updateItemsInPages(oldData, fezListAccessor, idUpdater) : oldData,
          );
        }
        return {removeDetail: false};
      }

      // LFG unjoin/leave: move from /fez/joined back into /fez/open ordered by startTime.
      if (isLfg && (isUnjoinAction || !isMember)) {
        queryClient.setQueriesData<InfiniteData<FezListData>>({queryKey: [FEZ_JOINED_ENDPOINT]}, oldData =>
          oldData ? removeFezFromPages(oldData, fezID) : oldData,
        );
        queryClient.setQueriesData<InfiniteData<FezListData>>(
          {queryKey: [FEZ_OPEN_ENDPOINT], predicate: shouldInsertIntoQuery},
          oldData => {
            if (!oldData) return oldData;
            const withoutFez = removeFezFromPages(oldData, fezID);
            return insertFezSorted(withoutFez, updatedFez, startTimeAscComparator);
          },
        );

        const idUpdater = (entry: FezData) => (entry.fezID === fezID ? updatedFez : entry);
        for (const keyPrefix of [FEZ_OWNER_ENDPOINT, FEZ_FORMER_ENDPOINT] as const) {
          queryClient.setQueriesData<InfiniteData<FezListData>>({queryKey: [keyPrefix]}, oldData =>
            oldData ? updateItemsInPages(oldData, fezListAccessor, idUpdater) : oldData,
          );
        }
        return {removeDetail: false};
      }

      // Personal/private leave: remove stale entries; user no longer has membership visibility.
      if (isPrivateEvent && !isMember) {
        for (const keyPrefix of fezListKeyPrefixes) {
          queryClient.setQueriesData<InfiniteData<FezListData>>({queryKey: [keyPrefix]}, oldData =>
            oldData ? removeFezFromPages(oldData, fezID) : oldData,
          );
        }
        return {removeDetail: true};
      }

      // Private event / seamail join (or in-place participant edits while still a member):
      // insert into matching /fez/joined caches when the fez is new to this user.
      if (isMember) {
        const matchesFez = (f: FezData) => f.fezID === fezID;
        queryClient.setQueriesData<InfiniteData<FezListData>>(
          {queryKey: [FEZ_JOINED_ENDPOINT], predicate: shouldInsertIntoQuery},
          oldData => {
            if (!oldData) return oldData;
            if (findInPages(oldData, fezListAccessor, matchesFez)) {
              const idUpdater = (entry: FezData) => (entry.fezID === fezID ? updatedFez : entry);
              return sortItemsInPages(
                updateItemsInPages(oldData, fezListAccessor, idUpdater),
                fezListAccessor,
                joinedSortComparator,
              );
            }
            const inserted = insertFezAtStart(oldData, updatedFez);
            return sortItemsInPages(inserted, fezListAccessor, joinedSortComparator);
          },
        );

        const idUpdater = (entry: FezData) => (entry.fezID === fezID ? updatedFez : entry);
        for (const keyPrefix of [FEZ_OWNER_ENDPOINT, FEZ_FORMER_ENDPOINT, FEZ_OPEN_ENDPOINT] as const) {
          queryClient.setQueriesData<InfiniteData<FezListData>>({queryKey: [keyPrefix]}, oldData =>
            oldData ? updateItemsInPages(oldData, fezListAccessor, idUpdater) : oldData,
          );
        }
        return {removeDetail: false};
      }

      // No transition required (e.g. participant edits without membership data).
      updateFezInListCachesWithReorder(fezID, () => updatedFez);
      return {removeDetail: false};
    },
    [computeCruiseDay, queryClient, updateFezInListCachesWithReorder],
  );

  /**
   * Remove a fez from all list caches and delete its detail cache.
   */
  const removeFezFromAllCaches = useCallback(
    (fezID: string) => {
      for (const keyPrefix of fezListKeyPrefixes) {
        queryClient.setQueriesData<InfiniteData<FezListData>>({queryKey: [keyPrefix]}, oldData =>
          oldData ? removeFezFromPages(oldData, fezID) : oldData,
        );
      }
      queryClient.removeQueries({queryKey: [getFezEndpoint(fezID)]});
    },
    [queryClient],
  );

  /**
   * Replace a FezData in all list and detail caches with server response data.
   * Moves the item to the top of /fez/joined and re-sorts /fez/open by startTime
   * since both fields may change on edit.
   */
  const updateFez = useCallback(
    (fezID: string, updatedFez: FezData) => {
      const matchesFez = (f: FezData) => f.fezID === fezID;

      queryClient.setQueriesData<InfiniteData<FezListData>>({queryKey: [FEZ_JOINED_ENDPOINT]}, oldData => {
        if (!oldData) return oldData;
        const existing = findInPages(oldData, fezListAccessor, matchesFez);
        if (!existing) return oldData;
        return moveItemToEdge(oldData, fezListAccessor, matchesFez, updatedFez, 'start');
      });

      const idUpdater = (entry: FezData) => (entry.fezID === fezID ? updatedFez : entry);
      for (const keyPrefix of [FEZ_OWNER_ENDPOINT, FEZ_FORMER_ENDPOINT] as const) {
        queryClient.setQueriesData<InfiniteData<FezListData>>({queryKey: [keyPrefix]}, oldData =>
          oldData ? updateItemsInPages(oldData, fezListAccessor, idUpdater) : oldData,
        );
      }

      updateFezDetailCache(fezID, () => updatedFez);

      queryClient.setQueriesData<InfiniteData<FezListData>>({queryKey: [FEZ_OPEN_ENDPOINT]}, oldData => {
        if (!oldData) return oldData;
        if (!findInPages(oldData, fezListAccessor, matchesFez)) return oldData;
        const filtered = filterItemsFromPages(oldData, fezListAccessor, f => !matchesFez(f));
        return sortedInsertIntoPages(filtered, fezListAccessor, updatedFez, startTimeAscComparator);
      });

      /**
       * When a fez moves to a different cruise day (startTime changes across
       * day boundaries), day-scoped list caches need realignment: remove from
       * caches whose cruiseday no longer matches, insert into those that do.
       * All-days queries (cruiseday undefined) are left untouched.
       */
      if (
        updatedFez.startTime &&
        (FezTypeHelpers.isLFGType(updatedFez.fezType) || FezTypeHelpers.isPrivateEventType(updatedFez.fezType))
      ) {
        const fezCruiseDay = computeCruiseDay(updatedFez.startTime);

        if (fezCruiseDay !== undefined) {
          const wrongDayPredicate = (query: {queryKey: readonly unknown[]}) => {
            const params = query.queryKey[1] as Record<string, unknown> | undefined;
            const cruiseDayParam = params?.cruiseday as number | string | undefined;
            if (cruiseDayParam === undefined) return false;
            return Number(cruiseDayParam) + 1 !== fezCruiseDay;
          };
          const rightDayPredicate = (query: {queryKey: readonly unknown[]}) => {
            const params = query.queryKey[1] as Record<string, unknown> | undefined;
            const cruiseDayParam = params?.cruiseday as number | string | undefined;
            if (cruiseDayParam === undefined) return false;
            // A matching day is not enough to earn an insert. These list caches are also scoped by
            // fez type (the LFG lists exclude private events and vice versa) and by ?favorite=true,
            // so a private event would otherwise appear in the owned-LFG list for its day until the
            // next refetch. Removal (wrongDayPredicate) stays day-only: dropping an entry from a
            // cache that should never have held it is correct either way.
            const favoriteMatch = !listParamsAreFavoritesOnly(params) || !!updatedFez.members?.isFavorite;
            return listParamsIncludeFez(params, updatedFez, fezCruiseDay) && favoriteMatch;
          };

          queryClient.setQueriesData<InfiniteData<FezListData>>(
            {queryKey: [FEZ_JOINED_ENDPOINT], predicate: wrongDayPredicate},
            oldData => (oldData ? removeFezFromPages(oldData, fezID) : oldData),
          );
          queryClient.setQueriesData<InfiniteData<FezListData>>(
            {queryKey: [FEZ_JOINED_ENDPOINT], predicate: rightDayPredicate},
            oldData => {
              if (!oldData) return oldData;
              if (oldData.pages.some(p => p.fezzes.some(f => f.fezID === updatedFez.fezID))) return oldData;
              return insertFezAtStart(oldData, updatedFez);
            },
          );

          queryClient.setQueriesData<InfiniteData<FezListData>>(
            {queryKey: [FEZ_OPEN_ENDPOINT], predicate: wrongDayPredicate},
            oldData => (oldData ? removeFezFromPages(oldData, fezID) : oldData),
          );
          queryClient.setQueriesData<InfiniteData<FezListData>>(
            {queryKey: [FEZ_OPEN_ENDPOINT], predicate: rightDayPredicate},
            oldData => {
              if (!oldData) return oldData;
              if (oldData.pages.some(p => p.fezzes.some(f => f.fezID === updatedFez.fezID))) return oldData;
              return insertFezSorted(oldData, updatedFez, startTimeAscComparator);
            },
          );

          queryClient.setQueriesData<InfiniteData<FezListData>>(
            {queryKey: [FEZ_OWNER_ENDPOINT], predicate: wrongDayPredicate},
            oldData => (oldData ? removeFezFromPages(oldData, fezID) : oldData),
          );
          queryClient.setQueriesData<InfiniteData<FezListData>>(
            {queryKey: [FEZ_OWNER_ENDPOINT], predicate: rightDayPredicate},
            oldData => {
              if (!oldData) return oldData;
              if (oldData.pages.some(p => p.fezzes.some(f => f.fezID === updatedFez.fezID))) return oldData;
              return insertFezAtStart(oldData, updatedFez);
            },
          );
        }
      }
    },
    [computeCruiseDay, updateFezDetailCache, queryClient],
  );

  /**
   * Insert a newly created fez into relevant list caches and seed its detail cache.
   * Seamail lists are sorted by lastModificationTime (descending) so new items prepend.
   * LFG/PersonalEvent API sort orders per endpoint:
   *   /fez/open   -> startTime ascending
   *   /fez/owner  -> createdAt descending
   *   /fez/joined -> updatedAt descending
   *   /fez/former -> createdAt descending
   * FezData lacks createdAt/updatedAt so descending lists use insertAtEdge('start').
   * When forUser is provided (e.g. 'TwitarrTeam', 'moderator'), only caches for that
   * user are updated so seamails created as a privileged user do not appear in other lists.
   */
  const createFez = useCallback(
    (fezData: FezData, forUser?: string) => {
      const normalizedForUser = forUser?.toLowerCase();
      const isSeamail = FezTypeHelpers.isSeamailType(fezData.fezType);

      const fezCruiseDay = computeCruiseDay(fezData.startTime);

      for (const keyPrefix of fezListKeyPrefixes) {
        queryClient.setQueriesData<InfiniteData<FezListData>>(
          {
            queryKey: [keyPrefix],
            predicate: query => {
              const params = query.queryKey[1] as Record<string, unknown> | undefined;
              const forUserMatch = (params?.foruser ?? undefined) === normalizedForUser;
              const typeMatch = listParamsIncludeFezType(params, fezData.fezType);
              const cruiseDayParam = params?.cruiseday as number | string | undefined;
              // Fez list queries (including personal events) use a 0-based "cruiseday" index
              // in query params, while calcCruiseDayTime returns a 1-based cruiseDay.
              // Align them before comparing so we only update caches for the correct day.
              const cruiseDayMatch =
                cruiseDayParam === undefined ||
                fezCruiseDay === undefined ||
                Number(cruiseDayParam) + 1 === fezCruiseDay;
              return forUserMatch && typeMatch && cruiseDayMatch;
            },
          },
          oldData => {
            if (!oldData) {
              return oldData;
            }
            const alreadyExists = oldData.pages.some(p => p.fezzes.some(f => f.fezID === fezData.fezID));
            if (alreadyExists) {
              return oldData;
            }
            if (!isSeamail && keyPrefix === FEZ_OPEN_ENDPOINT) {
              return insertFezSorted(oldData, fezData, startTimeAscComparator);
            }
            return insertFezAtStart(oldData, fezData);
          },
        );
      }
      queryClient.setQueryData<InfiniteData<FezData>>(fezDetailQueryKey(fezData.fezID), oldData => {
        if (oldData) {
          return oldData;
        }
        return {
          pages: [fezData],
          pageParams: [undefined],
        };
      });
    },
    [queryClient, computeCruiseDay, fezDetailQueryKey],
  );

  /**
   * After a moderator-initiated fez edit, patch the fez moderation cache:
   * update the cached title/info/location and insert a synthetic
   * FezEditLogData entry (the pre-edit snapshot). The server records the
   * authoritative edit log entry; this keeps the moderation screen in sync
   * until the next refetch.
   */
  const updateFezModeration = useCallback(
    (fezID: string, previousFez: FezData, updatedFez: FezData, editor: UserHeader) => {
      const newEdit: FezEditLogData = {
        fezID,
        editID: uuidv4(),
        createdAt: new Date().toISOString(),
        author: editor,
        title: previousFez.title,
        info: previousFez.info,
        location: previousFez.location ?? '',
      };
      queryClient.setQueriesData<FezModerationData>({queryKey: [getFezModerationEndpoint(fezID)]}, oldData =>
        oldData
          ? {
              ...oldData,
              fez: {
                ...oldData.fez,
                title: updatedFez.title,
                info: updatedFez.info,
                location: updatedFez.location,
              },
              edits: [...oldData.edits, newEdit],
            }
          : oldData,
      );
    },
    [queryClient],
  );

  /**
   * After Set State on a fez, patch public list and detail caches with the
   * visible title/info/location (quarantine placeholder vs real). Does not
   * touch `/mod/fez/{id}`, which keeps the unmasked fields.
   */
  const updateFezVisibility = useCallback(
    (
      fezID: string,
      fezType: FezType,
      status: ContentModerationStatus,
      realTitle: string,
      realInfo: string,
      realLocation: string | undefined,
    ) => {
      const title = publicFezField(realTitle, status, fezType) ?? realTitle;
      const info = publicFezField(realInfo, status, fezType) ?? realInfo;
      const location = publicFezField(realLocation, status, fezType);
      const updater = (fez: FezData): FezData => ({...fez, title, info, location});
      updateFezInAllListCaches(fezID, updater);
      updateFezDetailCache(fezID, updater);
    },
    [updateFezInAllListCaches, updateFezDetailCache],
  );

  /**
   * Remove a fez from all caches after deletion.
   */
  const deleteFez = useCallback(
    (fezID: string) => {
      removeFezFromAllCaches(fezID);
    },
    [removeFezFromAllCaches],
  );

  /**
   * Remove a deleted post from a fez, as after a moderator deletes it. Patches the detail cache (post
   * list, counts, posts paginator) and the counts on every list entry. No-op for a fez the viewer is
   * not a member of. Applying it twice would lower the counts twice, so call it once per delete.
   */
  const removePost = useCallback(
    (fezID: string, postID: number) => {
      cancelQueriesWithData(queryClient, [getFezEndpoint(fezID)]);
      const updater = (fez: FezData) => withoutFezPost(fez, postID);
      updateFezInAllListCaches(fezID, updater);
      updateFezDetailCache(fezID, updater);
    },
    [queryClient, updateFezInAllListCaches, updateFezDetailCache],
  );

  /**
   * Remove a participant from a fez, as after a moderator removes them from a private event.
   * Patches the participant list and `participantCount` in the detail and every list cache.
   */
  const removeParticipant = useCallback(
    (fezID: string, userID: string) => {
      cancelQueriesWithData(queryClient, [getFezEndpoint(fezID)]);
      const updater = (fez: FezData) => withoutFezParticipant(fez, userID);
      updateFezInAllListCaches(fezID, updater);
      updateFezDetailCache(fezID, updater);
    },
    [queryClient, updateFezInAllListCaches, updateFezDetailCache],
  );

  /**
   * After Set State on a fez post, patch the loaded posts of the detail cache with the visible text and
   * image (quarantine placeholder vs real). The real values come from the moderation payload, which
   * always holds them. Does not touch `/mod/fezpost/{id}`.
   */
  const updatePostVisibility = useCallback(
    (
      fezID: string,
      postID: number,
      status: ContentModerationStatus,
      realText: string,
      realImage: string | undefined,
    ) => {
      const text = publicFezPostText(realText, status);
      const image = publicFezPostImage(realImage, status);
      updateFezDetailCache(fezID, fez => withFezPostContent(fez, postID, text, image));
    },
    [updateFezDetailCache],
  );

  /**
   * Add or remove the user's reaction on a chat post, optimistically. Calling it again with `active`
   * inverted undoes it. Cancels a refetch of the chat that would overwrite it.
   */
  const updatePostReaction = useCallback(
    (fezID: string, postID: number, user: UserHeader, reaction: string, active: boolean) => {
      cancelQueriesWithData(queryClient, [getFezEndpoint(fezID)]);
      updateFezDetailCache(fezID, fez =>
        withFezPostReactions(fez, postID, reactions => withUserReaction(reactions, user, reaction, active)),
      );
    },
    [queryClient, updateFezDetailCache],
  );

  /**
   * Write a chat post's reactions as Swiftarr reported them, from a reaction response or a socket
   * update. A snapshot older than the cached one is ignored. An update for a post that is not cached
   * is dropped: the post arrives with its reactions when its page loads.
   *
   * Unlike `updatePostReaction` this does not cancel refetches. Socket updates arrive whenever anyone
   * in the chat reacts, and a cancelled page load is not restarted. A refetch that lands afterwards
   * carries the server's state, which is at least as new.
   */
  const setPostReactions = useCallback(
    (fezID: string, postID: number, reactions: ReactionData[], revision: number) => {
      updateFezDetailCache(fezID, fez => withFezPostReactions(fez, postID, () => reactions, revision));
    },
    [updateFezDetailCache],
  );

  /**
   * Mark a fez as cancelled across all caches.
   * The cancel mutation returns updated FezData, so replace with server response.
   */
  const cancelFez = useCallback(
    (fezID: string, updatedFez: FezData) => {
      updateFezInListCachesWithReorder(fezID, () => updatedFez);
      updateFezDetailCache(fezID, () => updatedFez);
    },
    [updateFezInListCachesWithReorder, updateFezDetailCache],
  );

  /**
   * Add a new post to the detail cache and update lastModificationTime,
   * postCount, and readCount in both list and detail caches.
   * The post mutation returns FezPostData (not the full FezData).
   * Socket payloads may send timestamp as a number: Swiftarr uses seconds since
   * 2001-01-01 (Swift Date reference). Normalize to ISO8601 string.
   * Idempotent: if the postID is already in the detail cache (mutation and socket
   * both delivering the same post), skip detail and list updates.
   */
  const appendPost = useCallback(
    (fezID: string, newPost: FezPostData) => {
      const now = new Date().toISOString();
      const rawTs = (newPost as {timestamp: string | number}).timestamp;
      const timestamp = swiftTimestampToISO(rawTs);
      const post: FezPostData = {...newPost, timestamp};
      const alreadyInCache = queryClient
        .getQueriesData<InfiniteData<FezData>>({queryKey: [getFezEndpoint(fezID)]})
        .some(([, data]) => data?.pages.some(page => page.members?.posts?.some(p => p.postID === post.postID)));
      if (alreadyInCache) {
        return;
      }

      // Add the new post only to the last page. updateFezDetailCache runs the updater on
      // every page, which would duplicate the post when fezPostsData is built from
      // data.pages.flatMap(page => page.members?.posts ?? []).
      queryClient.setQueriesData<InfiniteData<FezData>>({queryKey: [getFezEndpoint(fezID)]}, oldData => {
        if (!oldData?.pages.length) {
          return oldData;
        }
        const lastIndex = oldData.pages.length - 1;
        return {
          ...oldData,
          pages: oldData.pages.map((page, index) => {
            if (!page.members) {
              return page;
            }
            const isLastPage = index === lastIndex;
            const posts = isLastPage ? [...(page.members.posts ?? []), post] : page.members.posts;
            const nextCounts = applyAppendedPostCounts(page.members.postCount, page.members.readCount);
            return {
              ...page,
              lastModificationTime: now,
              members: {
                ...page.members,
                ...nextCounts,
                posts,
              },
            };
          }),
        };
      });

      updateFezInListCachesWithReorder(fezID, fez => {
        if (!fez.members) {
          return fez;
        }
        return {
          ...fez,
          lastModificationTime: now,
          members: {
            ...fez.members,
            ...applyAppendedPostCounts(fez.members.postCount, fez.members.readCount),
          },
        };
      });
    },
    [queryClient, updateFezInListCachesWithReorder],
  );

  /**
   * Replace FezData across all caches after a membership change (join, unjoin,
   * add participant, remove participant). These mutations return updated FezData.
   * Seeds the detail cache when this user was just added and has no `/fez/{id}`
   * query yet, matching createFez.
   */
  const updateMembership = useCallback(
    (fezID: string, updatedFez: FezData, action?: 'join' | 'unjoin') => {
      const {removeDetail} = updateMembershipInListCaches(fezID, updatedFez, action);
      if (removeDetail) {
        queryClient.removeQueries({queryKey: [getFezEndpoint(fezID)]});
        return;
      }
      updateFezDetailCache(fezID, () => updatedFez);
      queryClient.setQueryData<InfiniteData<FezData>>(fezDetailQueryKey(fezID), oldData => {
        if (oldData) {
          return oldData;
        }
        return {
          pages: [updatedFez],
          pageParams: [undefined],
        };
      });
    },
    [queryClient, updateMembershipInListCaches, updateFezDetailCache, fezDetailQueryKey],
  );

  /**
   * Find a list-shaped FezData for this fez in the caches, for inserting into a list cache.
   * Prefers list caches (already list-shaped) over the detail cache, and strips members.posts
   * from a detail copy so list caches stay light. Undefined when the fez isn't cached at all.
   */
  const findCachedListFez = useCallback(
    (fezID: string): FezData | undefined => {
      const matchesFez = (f: FezData) => f.fezID === fezID;
      for (const keyPrefix of fezListKeyPrefixes) {
        for (const [, data] of queryClient.getQueriesData<InfiniteData<FezListData>>({queryKey: [keyPrefix]})) {
          const found = data ? findInPages(data, fezListAccessor, matchesFez) : undefined;
          if (found) {
            return found;
          }
        }
      }
      for (const [, data] of queryClient.getQueriesData<InfiniteData<FezData>>({queryKey: [getFezEndpoint(fezID)]})) {
        const detailFez = data?.pages[0];
        if (detailFez) {
          return detailFez.members?.posts
            ? {...detailFez, members: {...detailFez.members, posts: undefined}}
            : detailFez;
        }
      }
      return undefined;
    },
    [queryClient],
  );

  /**
   * Toggle isFavorite on a fez in all caches. The favorite mutation returns void,
   * so we optimistically flip the flag. Unlike mute, no endpoint sorts by favorite,
   * so every list cache gets a plain in-place update.
   *
   * Favoriting also changes *membership* of any favorites-only cache (?favorite=true on
   * /fez/joined or /fez/owner), not just a field: the fez has to be added to or removed from
   * those lists. Both directions are done locally from the copy we already hold, so no refetch
   * is needed. This mirrors how useForumCacheReducer's updateToggleListCache maintains
   * /forum/favorites.
   *
   * Favoriting does NOT move the fez within any list: swiftarr's favoriteAddHandler saves only
   * the FezParticipant pivot, never the FriendlyFez, so updatedAt is untouched and no endpoint
   * sorts on isFavorite. The insert below is therefore placement by the fez's existing sort key,
   * not a re-sort. /fez/joined is updatedAt-descending, which lastModificationTime mirrors, so a
   * sorted insert lands where the server would put it. /fez/owner is createdAt-descending, which
   * FezData cannot express, so it prepends -- the same concession createFez documents.
   */
  const updateFavorite = useCallback(
    (fezID: string, isFavorite: boolean) => {
      for (const keyPrefix of fezListKeyPrefixes) {
        cancelQueriesWithData(queryClient, [keyPrefix]);
      }
      cancelQueriesWithData(queryClient, [getFezEndpoint(fezID)]);

      const favoriteUpdater = (fez: FezData): FezData => ({
        ...fez,
        members: fez.members ? {...fez.members, isFavorite} : fez.members,
      });

      updateFezInAllListCaches(fezID, favoriteUpdater);
      updateFezDetailCache(fezID, favoriteUpdater);

      // Read the fez back only when favoriting, and after the updates above so the copy we
      // insert already carries isFavorite: true.
      const cachedFez = isFavorite ? findCachedListFez(fezID) : undefined;
      const insertFez = cachedFez ? favoriteUpdater(cachedFez) : undefined;
      const insertCruiseDay = insertFez ? computeCruiseDay(insertFez.startTime) : undefined;

      for (const keyPrefix of favoriteFilterableKeyPrefixes) {
        queryClient.setQueriesData<InfiniteData<FezListData>>(
          {
            queryKey: [keyPrefix],
            predicate: query => {
              const params = query.queryKey[1] as Record<string, unknown> | undefined;
              if (!listParamsAreFavoritesOnly(params)) {
                return false;
              }
              // Removal applies to every favorites-only cache; insertion only to the ones
              // whose other filters (type, cruise day) this fez also satisfies.
              return !isFavorite || (!!insertFez && listParamsIncludeFez(params, insertFez, insertCruiseDay));
            },
          },
          oldData => {
            if (!oldData) {
              return oldData;
            }
            if (!isFavorite) {
              return removeFezFromPages(oldData, fezID);
            }
            if (!insertFez || findInPages(oldData, fezListAccessor, f => f.fezID === fezID)) {
              return oldData;
            }
            return keyPrefix === FEZ_JOINED_ENDPOINT
              ? insertFezSorted(oldData, insertFez, joinedSortComparator)
              : insertFezAtStart(oldData, insertFez);
          },
        );
      }
    },
    [queryClient, updateFezInAllListCaches, updateFezDetailCache, findCachedListFez, computeCruiseDay],
  );

  /**
   * Toggle isMuted on a fez in all caches. The mute mutation returns void,
   * so we optimistically flip the flag. Re-sorts /fez/joined: unmuted first,
   * muted last, then lastModificationTime desc to match the API.
   */
  const updateMute = useCallback(
    (fezID: string, isMuted: boolean) => {
      for (const keyPrefix of fezListKeyPrefixes) {
        cancelQueriesWithData(queryClient, [keyPrefix]);
      }
      cancelQueriesWithData(queryClient, [getFezEndpoint(fezID)]);
      const muteUpdater = (fez: FezData): FezData => ({
        ...fez,
        members: fez.members ? {...fez.members, isMuted} : fez.members,
      });
      const idUpdater = (entry: FezData) => (entry.fezID === fezID ? muteUpdater(entry) : entry);

      // /fez/joined: apply mute + re-sort in a single callback
      queryClient.setQueriesData<InfiniteData<FezListData>>({queryKey: [FEZ_JOINED_ENDPOINT]}, oldData => {
        if (!oldData) return oldData;
        const withMute = updateItemsInPages(oldData, fezListAccessor, idUpdater);
        return sortItemsInPages(withMute, fezListAccessor, joinedSortComparator);
      });

      // Other list caches: in-place mute update only (no sort needed)
      for (const keyPrefix of otherListKeyPrefixes) {
        queryClient.setQueriesData<InfiniteData<FezListData>>({queryKey: [keyPrefix]}, oldData =>
          oldData ? updateItemsInPages(oldData, fezListAccessor, idUpdater) : oldData,
        );
      }

      updateFezDetailCache(fezID, muteUpdater);
    },
    [updateFezDetailCache, queryClient],
  );

  /**
   * Update readCount in all caches after viewing a fez. Local-only, no server call.
   * Sets readCount = postCount (fully read), clamped so unread cannot go negative.
   * When markReadCancelPush is enabled, also dismisses any displayed notification
   * whose ID is this fez (Seamail, LFG, and Private Event notifications all use fezID).
   */
  const markRead = useCallback(
    (fezID: string) => {
      /**
       * Set members.readCount to postCount (fully read). Returns the same
       * reference when the fez has no members or counts are already equal.
       */
      const readUpdater = (fez: FezData): FezData => {
        if (!fez.members) {
          return fez;
        }
        const next = applyMarkReadCounts(fez.members.postCount, fez.members.readCount);
        if (postReadCountsUnchanged(fez.members, next)) {
          return fez;
        }
        return {
          ...fez,
          members: {...fez.members, ...next},
        };
      };
      updateFezInAllListCaches(fezID, readUpdater);
      updateFezDetailCache(fezID, readUpdater);
      if (appConfig.markReadCancelPush) {
        void cancelContentNotification(fezID);
      }
    },
    [appConfig.markReadCancelPush, updateFezInAllListCaches, updateFezDetailCache],
  );

  /**
   * Invalidate a specific fez's detail cache and all list caches.
   * Use when a server-driven event (e.g. socket notification) tells us data
   * may be stale but we don't have the updated data locally.
   * refetchType 'all' also refetches inactive observers so already-fetched
   * screens (Day Planner, seamail/LFG lists) pick up addedTo/canceled events
   * without a manual refresh. The predicate excludes queries with no queryFn
   * (persisted-cache entries whose screen hasn't been mounted this session)
   * since react-query has nothing to refetch them with and throws otherwise.
   * TODO: derive the intended data from the socket payload.
   */
  const invalidateFez = useCallback(
    (fezID?: string) => {
      const hasQueryFn: InvalidateQueryFilters['predicate'] = query => typeof query.options.queryFn === 'function';
      const invalidations = getFezListCacheKeys().map(queryKey =>
        queryClient.invalidateQueries({queryKey, predicate: hasQueryFn, refetchType: 'all'}),
      );
      if (fezID) {
        // Only an active (focused, see useFezData) detail query refetches. Swiftarr marks the fez
        // read on every detail GET, so refetching a cached or out-of-view chat when a new post
        // arrives would mark it read unseen; it is marked stale and refetches when next viewed.
        invalidations.push(
          queryClient.invalidateQueries({
            queryKey: [getFezEndpoint(fezID)],
            predicate: hasQueryFn,
            refetchType: 'active',
          }),
        );
      }
      return Promise.all(invalidations);
    },
    [queryClient],
  );

  return {
    appendPost,
    cancelFez,
    createFez,
    deleteFez,
    invalidateFez,
    markRead,
    primeFezDetail,
    removeParticipant,
    removePost,
    setPostReactions,
    updateFavorite,
    updateFez,
    updateFezModeration,
    updateFezVisibility,
    updateMembership,
    updateMute,
    updatePostReaction,
    updatePostVisibility,
  };
};
