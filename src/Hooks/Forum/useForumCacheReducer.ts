import {type InfiniteData, useQueryClient} from '@tanstack/react-query';
import {useCallback} from 'react';
import {v4 as uuidv4} from 'uuid';

import {useConfig} from '#src/Context/Contexts/ConfigContext';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {ContentModerationStatus} from '#src/Enums/ContentModerationStatus';
import {ForumSort, ForumSortDirection} from '#src/Enums/ForumSortFilter';
import type {LikeType} from '#src/Enums/LikeType';
import {
  cancelQueriesWithData,
  filterItemsFromPages,
  findInPages,
  insertAtEdge,
  moveItemToEdge,
  type PageItemAccessor,
  sortedInsertIntoPages,
  updateItemsInPages,
} from '#src/Libraries/CacheReduction';
import {
  adjustCategoryThreadCount,
  buildDirectionalComparator,
  compareCategoryForumListData,
  extractSortParams,
  getEffectiveDirection,
  getUserLegacyReactions,
  insertThreadIntoCategoryPages,
  removeThreadFromPages,
  withPostContent,
  withPostDetailReactions,
  withPostReactions,
  withReaction,
  withThreadCategory,
  withUserLegacyReactions,
} from '#src/Libraries/Forum/ForumCacheReduction';
import {publicForumPostImages, publicForumPostText, publicForumTitle} from '#src/Libraries/Moderation/Content';
import {
  applyAppendedPostCounts,
  applyDeletedPostCounts,
  applyMarkReadCounts,
  postReadCountsUnchanged,
} from '#src/Libraries/UnreadCounts';
import {
  FORUM_CATEGORIES_ENDPOINT,
  FORUM_FAVORITES_ENDPOINT,
  FORUM_MUTES_ENDPOINT,
  FORUM_OWNER_ENDPOINT,
  FORUM_POST_SEARCH_ENDPOINT,
  FORUM_RECENT_ENDPOINT,
  FORUM_SEARCH_DATA_ENDPOINTS,
  getForumCacheKeys,
  getForumCategoryEndpoint,
  getForumPinnedPostsEndpoint,
  getForumPostEndpoint,
  getForumThreadByPostEndpoint,
  getForumThreadEndpoint,
  isForumThreadByPostEndpoint,
} from '#src/Queries/Forum/ForumCacheKeys';
import {getForumModerationEndpoint, getForumPostModerationEndpoint} from '#src/Queries/Moderation/ModerationCacheKeys';
import type {
  CategoryData,
  ForumData,
  ForumEditLogData,
  ForumListData,
  ForumModerationData,
  ForumPostModerationData,
  ForumSearchData,
  PostData,
  PostDetailData,
  PostEditLogData,
  PostSearchData,
  ReactionData,
  UserHeader,
} from '#src/Structs/ControllerStructs';

/**
 * Query key prefixes for forum list caches that contain ForumSearchData
 * (each has `forumThreads: ForumListData[]`).
 */
const forumSearchDataKeys = FORUM_SEARCH_DATA_ENDPOINTS;

/** Accessor for ForumSearchData pages (forumThreads is required). */
const forumSearchAccessor: PageItemAccessor<ForumSearchData, ForumListData> = {
  get: page => page.forumThreads,
  set: (page, items) => ({...page, forumThreads: items}),
};

/** Accessor for CategoryData pages (forumThreads is optional). */
const categoryAccessor: PageItemAccessor<CategoryData, ForumListData> = {
  get: page => page.forumThreads,
  set: (page, items) => ({...page, forumThreads: items}),
};

/** Accessor for PostSearchData pages. */
const postSearchAccessor: PageItemAccessor<PostSearchData, PostData> = {
  get: page => page.posts,
  set: (page, items) => ({...page, posts: items}),
};

/** Accessor for ForumData posts within thread pages. */
const forumDataPostAccessor: PageItemAccessor<ForumData, PostData> = {
  get: page => page.posts,
  set: (page, items) => ({...page, posts: items}),
};

/**
 * Updates a ForumListData entry in-place-style (returns new object) when
 * it matches the given forumID.
 */
const updateForumListEntry = (entry: ForumListData, forumID: string, newPost: PostData): ForumListData => {
  if (entry.forumID !== forumID) {
    return entry;
  }
  return {
    ...entry,
    ...applyAppendedPostCounts(entry.postCount, entry.readCount),
    lastPoster: newPost.author,
    lastPostAt: newPost.createdAt,
  };
};

/**
 * Build ForumListData from the first page of a thread cache (ForumData).
 * Used when prepending a thread to the recent list that wasn't already in that cache.
 */
const forumListDataFromForumData = (page: ForumData): ForumListData => {
  const posts = page.posts;
  const firstPost = posts[0];
  const lastPost = posts[posts.length - 1];
  const postCount = page.paginator?.total ?? posts.length;
  return {
    forumID: page.forumID,
    categoryID: page.categoryID,
    creator: page.creator,
    title: page.title,
    postCount,
    readCount: postCount,
    createdAt: firstPost?.createdAt ?? new Date().toISOString(),
    lastPoster: lastPost?.author ?? page.creator,
    lastPostAt: lastPost?.createdAt,
    isLocked: page.isLocked,
    isFavorite: page.isFavorite,
    isMuted: page.isMuted,
    isPinned: page.isPinned,
  };
};

/**
 * Hook that exposes discrete actions for optimistically updating React Query
 * caches after forum mutations. Each action calls `setQueryData` /
 * `setQueriesData` and always returns new objects so React Query detects the
 * change and triggers re-renders.
 *
 * No local state, no useReducer -- just named functions that transform the cache.
 */
export const useForumCacheReducer = () => {
  const queryClient = useQueryClient();
  const {appConfig} = useConfig();
  const {defaultForumSortOrder, defaultForumSortDirection} = appConfig.userPreferences;
  const {currentUserID} = useSession();

  /**
   * Search all forum list caches (ForumSearchData, CategoryData, thread detail)
   * for a ForumListData entry matching forumID. Optionally exclude a key prefix.
   */
  const findForumListEntry = useCallback(
    (forumID: string, categoryID: string | undefined, excludeKey?: string): ForumListData | undefined => {
      const matchesForum = (t: ForumListData) => t.forumID === forumID;
      for (const keyPrefix of forumSearchDataKeys) {
        if (keyPrefix === excludeKey) {
          continue;
        }
        for (const [, data] of queryClient.getQueriesData<InfiniteData<ForumSearchData>>({queryKey: [keyPrefix]})) {
          if (data) {
            const entry = findInPages(data, forumSearchAccessor, matchesForum);
            if (entry) {
              return entry;
            }
          }
        }
      }
      if (categoryID) {
        for (const [, data] of queryClient.getQueriesData<InfiniteData<CategoryData>>({
          queryKey: [getForumCategoryEndpoint(categoryID)],
        })) {
          if (data) {
            const entry = findInPages(data, categoryAccessor, matchesForum);
            if (entry) {
              return entry;
            }
          }
        }
      }
      const threadEntries = queryClient.getQueriesData<InfiniteData<ForumData>>({
        queryKey: [getForumThreadEndpoint(forumID)],
      });
      const firstPage = threadEntries[0]?.[1]?.pages?.[0];
      if (firstPage) {
        return forumListDataFromForumData(firstPage);
      }
      return undefined;
    },
    [queryClient],
  );

  /**
   * Update a ForumListData entry (matched by forumID) across all ForumSearchData
   * list caches and the CategoryData cache for the given category.
   * Optionally exclude certain key prefixes (e.g. when handling them separately).
   */
  const updateForumListInAllCaches = useCallback(
    (
      forumID: string,
      categoryID: string | undefined,
      updater: (entry: ForumListData) => ForumListData,
      excludeKeyPrefixes?: string[],
    ) => {
      const idUpdater = (entry: ForumListData) => (entry.forumID === forumID ? updater(entry) : entry);
      const excludeSet = excludeKeyPrefixes ? new Set(excludeKeyPrefixes) : undefined;
      for (const keyPrefix of forumSearchDataKeys) {
        if (excludeSet?.has(keyPrefix)) {
          continue;
        }
        queryClient.setQueriesData<InfiniteData<ForumSearchData>>({queryKey: [keyPrefix]}, oldData =>
          oldData ? updateItemsInPages(oldData, forumSearchAccessor, idUpdater) : oldData,
        );
      }
      if (categoryID) {
        queryClient.setQueriesData<InfiniteData<CategoryData>>(
          {queryKey: [getForumCategoryEndpoint(categoryID)]},
          oldData => (oldData ? updateItemsInPages(oldData, categoryAccessor, idUpdater) : oldData),
        );
      }
    },
    [queryClient],
  );

  /**
   * Update the ForumData in thread detail caches (InfiniteData<ForumData>).
   * Handles both /forum/{forumID} and /forum/post/{postID}/forum key patterns.
   */
  const updateForumThreadCache = useCallback(
    (forumID: string, updater: (page: ForumData, index: number, pages: ForumData[]) => ForumData) => {
      queryClient.setQueriesData<InfiniteData<ForumData>>({queryKey: [getForumThreadEndpoint(forumID)]}, oldData => {
        if (!oldData) {
          return oldData;
        }
        return {
          ...oldData,
          pages: oldData.pages.map(updater),
        };
      });
      // Also update /forum/post/{postID}/forum caches for this forum.
      for (const query of queryClient.getQueryCache().findAll({
        predicate: q => typeof q.queryKey[0] === 'string' && isForumThreadByPostEndpoint(q.queryKey[0]),
      })) {
        queryClient.setQueryData<InfiniteData<ForumData>>(query.queryKey, oldData => {
          if (!oldData || oldData.pages[0]?.forumID !== forumID) {
            return oldData;
          }
          return {
            ...oldData,
            pages: oldData.pages.map(updater),
          };
        });
      }
    },
    [queryClient],
  );

  /**
   * Update a PostData (matched by postID) across thread caches.
   * Handles both /forum/{forumID} and /forum/post/{postID}/forum.
   */
  const updatePostInThreadCaches = useCallback(
    (postID: number, forumID: string | undefined, updater: (post: PostData) => PostData) => {
      const postUpdater = (post: PostData) => (post.postID === postID ? updater(post) : post);
      if (forumID) {
        queryClient.setQueriesData<InfiniteData<ForumData>>({queryKey: [getForumThreadEndpoint(forumID)]}, oldData =>
          oldData ? updateItemsInPages(oldData, forumDataPostAccessor, postUpdater) : oldData,
        );
      }
      queryClient.setQueriesData<InfiniteData<ForumData>>(
        {queryKey: [getForumThreadByPostEndpoint(postID)]},
        oldData => (oldData ? updateItemsInPages(oldData, forumDataPostAccessor, postUpdater) : oldData),
      );
    },
    [queryClient],
  );

  /**
   * Update a PostData (matched by postID) across all post search caches.
   */
  const updatePostInSearchCaches = useCallback(
    (postID: number, updater: (post: PostData) => PostData) => {
      const postUpdater = (post: PostData) => (post.postID === postID ? updater(post) : post);
      queryClient.setQueriesData<InfiniteData<PostSearchData>>({queryKey: [FORUM_POST_SEARCH_ENDPOINT]}, oldData =>
        oldData ? updateItemsInPages(oldData, postSearchAccessor, postUpdater) : oldData,
      );
    },
    [queryClient],
  );

  /**
   * Insert (or find-update-reinsert) a ForumListData entry in sorted position
   * across all category cache queries for the given categoryID.
   * When entryOrFactory is a function, it receives the per-query data and
   * returns the entry to insert (or undefined to skip that query).
   * An optional filterPredicate removes existing items before insertion.
   */
  const sortedUpsertInCategoryCaches = useCallback(
    (
      categoryID: string,
      entryOrFactory: ForumListData | ((data: InfiniteData<CategoryData>) => ForumListData | undefined),
      filterPredicate?: (t: ForumListData) => boolean,
    ) => {
      for (const query of queryClient.getQueryCache().findAll({
        queryKey: [getForumCategoryEndpoint(categoryID)],
      })) {
        queryClient.setQueryData<InfiniteData<CategoryData>>(query.queryKey, oldData => {
          if (!oldData) {
            return oldData;
          }
          const entry = typeof entryOrFactory === 'function' ? entryOrFactory(oldData) : entryOrFactory;
          if (!entry) {
            return oldData;
          }
          const firstPage = oldData.pages[0];
          const {sort, direction} = extractSortParams(
            query.queryKey,
            query.queryKey[0] as string,
            {sort: defaultForumSortOrder, direction: defaultForumSortDirection},
            firstPage?.isEventCategory,
            firstPage?.defaultSort,
          );
          const compareFn = (a: ForumListData, b: ForumListData) => compareCategoryForumListData(a, b, sort, direction);
          const base = filterPredicate ? filterItemsFromPages(oldData, categoryAccessor, filterPredicate) : oldData;
          return sortedInsertIntoPages(base, categoryAccessor, entry, compareFn);
        });
      }
    },
    [queryClient, defaultForumSortOrder, defaultForumSortDirection],
  );

  /**
   * Move (or insert) a ForumListData entry to the correct edge across all
   * queries matching a ForumSearchData key prefix. Computes direction/edge
   * from ForumSort.update and query params.
   *
   * Default "found" behavior: moveItemToEdge with updater applied.
   * Default "not found" behavior: return oldData unchanged.
   * Override either via onFound / onNotFound callbacks.
   */
  const moveForumToEdgeInSearchCaches = useCallback(
    (
      keyPrefix: string,
      matcher: (t: ForumListData) => boolean,
      updater: (entry: ForumListData) => ForumListData,
      options?: {
        onNotFound?: (
          oldData: InfiniteData<ForumSearchData>,
          edge: 'start' | 'end',
        ) => InfiniteData<ForumSearchData> | undefined;
        onFound?: (
          oldData: InfiniteData<ForumSearchData>,
          foundEntry: ForumListData,
          edge: 'start' | 'end',
        ) => InfiniteData<ForumSearchData>;
      },
    ) => {
      for (const query of queryClient.getQueryCache().findAll({queryKey: [keyPrefix]})) {
        const params = query.queryKey[1] as Record<string, string> | undefined;
        const direction = getEffectiveDirection(
          ForumSort.update,
          (params?.order as ForumSortDirection) ?? defaultForumSortDirection,
        );
        const edge = direction === ForumSortDirection.descending ? 'start' : 'end';

        queryClient.setQueryData<InfiniteData<ForumSearchData>>(query.queryKey, oldData => {
          if (!oldData) {
            return oldData;
          }
          const foundEntry = findInPages(oldData, forumSearchAccessor, matcher);
          if (!foundEntry) {
            return options?.onNotFound?.(oldData, edge) ?? oldData;
          }
          if (options?.onFound) {
            return options.onFound(oldData, foundEntry, edge);
          }
          return moveItemToEdge(oldData, forumSearchAccessor, matcher, updater(foundEntry), edge);
        });
      }
    },
    [queryClient, defaultForumSortDirection],
  );

  /**
   * Prepend a PostData to the "your posts" (byself) PostSearchData cache.
   */
  const prependToByselfPostSearch = useCallback(
    (post: PostData) => {
      queryClient.setQueriesData<InfiniteData<PostSearchData>>(
        {queryKey: [FORUM_POST_SEARCH_ENDPOINT, {byself: true}]},
        oldData => {
          if (!oldData) {
            return oldData;
          }
          return {
            ...oldData,
            pages: oldData.pages.map((page, i) => (i === 0 ? {...page, posts: [post, ...page.posts]} : page)),
          };
        },
      );
    },
    [queryClient],
  );

  /**
   * Insert a ForumListData entry in sorted position across all queries
   * matching a ForumSearchData key prefix. Extracts sort params from
   * query keys and builds a directional comparator.
   */
  const sortedInsertIntoSearchCaches = useCallback(
    (keyPrefix: string, entry: ForumListData) => {
      for (const query of queryClient.getQueryCache().findAll({queryKey: [keyPrefix]})) {
        const {sort, direction} = extractSortParams(query.queryKey, keyPrefix, {
          sort: defaultForumSortOrder,
          direction: defaultForumSortDirection,
        });
        const compareFn = buildDirectionalComparator(sort, direction);
        queryClient.setQueryData<InfiniteData<ForumSearchData>>(query.queryKey, oldData =>
          oldData ? sortedInsertIntoPages(oldData, forumSearchAccessor, entry, compareFn) : oldData,
        );
      }
    },
    [queryClient, defaultForumSortOrder, defaultForumSortDirection],
  );

  /**
   * Append a newly created post to the thread cache and update all forum
   * list caches with the new post count / last poster info.
   * The category and recent caches are handled separately so that the
   * thread is moved to the correct sorted position (not just updated in place).
   */
  const appendPost = useCallback(
    (forumID: string, categoryID: string, newPost: PostData) => {
      updateForumThreadCache(forumID, (page, i, pages) => {
        if (i !== pages.length - 1) {
          return page;
        }
        if (page.posts.some(p => p.postID === newPost.postID)) {
          return page;
        }
        return {
          ...page,
          posts: [...page.posts, newPost],
        };
      });

      const listUpdater = (entry: ForumListData) => updateForumListEntry(entry, forumID, newPost);
      const matchesForum = (t: ForumListData) => t.forumID === forumID;

      // Update all ForumSearchData list caches except /forum/recent and /forum/favorites (handled below).
      updateForumListInAllCaches(forumID, undefined, listUpdater, [FORUM_RECENT_ENDPOINT, FORUM_FAVORITES_ENDPOINT]);

      // Re-sort the category cache: find the old entry, update it, and re-insert in sorted position.
      sortedUpsertInCategoryCaches(
        categoryID,
        data => {
          const found = findInPages(data, categoryAccessor, matchesForum);
          return found ? listUpdater(found) : undefined;
        },
        t => !matchesForum(t),
      );

      // Move the thread to the correct edge in the /forum/favorites cache.
      moveForumToEdgeInSearchCaches(FORUM_FAVORITES_ENDPOINT, matchesForum, listUpdater);

      // Move the thread to the correct edge in the /forum/recent cache.
      moveForumToEdgeInSearchCaches(FORUM_RECENT_ENDPOINT, matchesForum, listUpdater, {
        onNotFound: (oldData, edge) => {
          const threadCacheEntries = queryClient.getQueriesData<InfiniteData<ForumData>>({
            queryKey: [getForumThreadEndpoint(forumID)],
          });
          const firstPage = threadCacheEntries[0]?.[1]?.pages?.[0];
          if (firstPage) {
            return insertAtEdge(oldData, forumSearchAccessor, listUpdater(forumListDataFromForumData(firstPage)), edge);
          }
          return undefined;
        },
      });

      // Prepend to "your posts" (byself) cache when the post was created by the current user.
      if (newPost.author.userID === currentUserID) {
        prependToByselfPostSearch(newPost);
      }
    },
    [
      updateForumThreadCache,
      updateForumListInAllCaches,
      sortedUpsertInCategoryCaches,
      moveForumToEdgeInSearchCaches,
      prependToByselfPostSearch,
      queryClient,
      currentUserID,
    ],
  );

  /**
   * Mark a forum as read in all list caches. Local-only, no server call.
   * When readCount is provided, sets readCount to the higher of the existing
   * value and the given count (partial read from fetched pages). When omitted,
   * marks the thread fully read (readCount = postCount).
   * `serverPostCount` (typically ForumData.paginator.total) raises a stale list
   * postCount so readCount cannot exceed it and produce a negative unread badge.
   * When the update was not a no-op, the thread is moved to the top of the
   * recent list.
   */
  const markRead = useCallback(
    (forumID: string, categoryID?: string, readCount?: number, serverPostCount?: number) => {
      /**
       * Next post/read counts for a list entry after this mark-read.
       */
      const nextCounts = (entry: ForumListData) =>
        applyMarkReadCounts(entry.postCount, entry.readCount, readCount, serverPostCount);

      /**
       * Apply mark-read counts to a matching ForumListData, returning the same
       * reference when the counts would not change.
       */
      const updater = (entry: ForumListData): ForumListData => {
        const next = nextCounts(entry);
        if (postReadCountsUnchanged(entry, next)) {
          return entry;
        }
        return {...entry, ...next};
      };
      updateForumListInAllCaches(forumID, categoryID, updater, [FORUM_RECENT_ENDPOINT]);

      const matchesForum = (t: ForumListData) => t.forumID === forumID;

      moveForumToEdgeInSearchCaches(FORUM_RECENT_ENDPOINT, matchesForum, updater, {
        onNotFound: (oldData, edge) => {
          const threadCacheEntries = queryClient.getQueriesData<InfiniteData<ForumData>>({
            queryKey: [getForumThreadEndpoint(forumID)],
          });
          const firstPage = threadCacheEntries[0]?.[1]?.pages?.[0];
          if (firstPage) {
            const fallbackEntry = forumListDataFromForumData(firstPage);
            return insertAtEdge(oldData, forumSearchAccessor, updater(fallbackEntry), edge);
          }
          return undefined;
        },
        onFound: (oldData, foundEntry, edge) => {
          const updatedEntry = updater(foundEntry);
          if (foundEntry.readCount >= updatedEntry.readCount && foundEntry.postCount >= updatedEntry.postCount) {
            return updateItemsInPages(oldData, forumSearchAccessor, t => (matchesForum(t) ? updatedEntry : t));
          }
          return moveItemToEdge(oldData, forumSearchAccessor, matchesForum, updatedEntry, edge);
        },
      });
    },
    [queryClient, updateForumListInAllCaches, moveForumToEdgeInSearchCaches],
  );

  /**
   * Cancel in-flight queries that a forum toggle reducer is about to write over.
   * Without this, a refetch already in flight when the user taps can resolve after
   * our optimistic write and stomp it back to the stale value.
   */
  const cancelForumQueries = useCallback(
    (forumID: string, categoryID?: string) => {
      for (const keyPrefix of forumSearchDataKeys) {
        cancelQueriesWithData(queryClient, [keyPrefix]);
      }
      cancelQueriesWithData(queryClient, [getForumThreadEndpoint(forumID)]);
      if (categoryID) {
        cancelQueriesWithData(queryClient, [getForumCategoryEndpoint(categoryID)]);
      }
    },
    [queryClient],
  );

  /**
   * Invalidate the forum list and thread caches for a forum. Use after an optimistic
   * reducer call rolls back on `onError`, so the server -- not our captured stale copy --
   * gets the last word.
   */
  const invalidateForum = useCallback(
    (forumID?: string, categoryID?: string) => {
      return Promise.all(
        getForumCacheKeys({forumID, categoryID}).map(queryKey => queryClient.invalidateQueries({queryKey})),
      );
    },
    [queryClient],
  );

  /**
   * Invalidate one post's detail cache. Rollback and desync only, for a change that was applied
   * to the post detail optimistically.
   */
  const invalidatePost = useCallback(
    (postID: number) => queryClient.invalidateQueries({queryKey: [getForumPostEndpoint(postID)]}),
    [queryClient],
  );

  /**
   * Toggle a boolean field (isFavorite or isMuted) for a forum across all caches.
   * When toggling on, the entry is inserted into the target list cache in sorted order.
   * When toggling off, the entry is removed from the target list cache.
   */
  const updateToggleListCache = useCallback(
    (
      forumID: string,
      categoryID: string | undefined,
      newValue: boolean,
      field: 'isFavorite' | 'isMuted',
      targetKeyPrefix: string,
    ) => {
      cancelForumQueries(forumID, categoryID);
      if (newValue) {
        updateForumListInAllCaches(forumID, categoryID, entry => ({...entry, [field]: true}), [targetKeyPrefix]);

        const foundEntry = findForumListEntry(forumID, categoryID, targetKeyPrefix);
        if (foundEntry) {
          const updatedEntry: ForumListData = {...foundEntry, [field]: true};
          for (const query of queryClient.getQueryCache().findAll({queryKey: [targetKeyPrefix]})) {
            const {sort, direction} = extractSortParams(query.queryKey, targetKeyPrefix, {
              sort: defaultForumSortOrder,
              direction: defaultForumSortDirection,
            });
            const compareFn = buildDirectionalComparator(sort, direction);
            queryClient.setQueryData<InfiniteData<ForumSearchData>>(query.queryKey, oldData => {
              if (!oldData) {
                return oldData;
              }
              const alreadyExists = oldData.pages.some(p => p.forumThreads.some(t => t.forumID === forumID));
              if (alreadyExists) {
                return updateItemsInPages(oldData, forumSearchAccessor, t =>
                  t.forumID === forumID ? updatedEntry : t,
                );
              }
              return sortedInsertIntoPages(oldData, forumSearchAccessor, updatedEntry, compareFn);
            });
          }
        }
      } else {
        updateForumListInAllCaches(forumID, categoryID, entry => ({...entry, [field]: false}), [targetKeyPrefix]);
        queryClient.setQueriesData<InfiniteData<ForumSearchData>>({queryKey: [targetKeyPrefix]}, oldData =>
          oldData ? filterItemsFromPages(oldData, forumSearchAccessor, entry => entry.forumID !== forumID) : oldData,
        );
      }
      updateForumThreadCache(forumID, page => ({...page, [field]: newValue}));
    },
    [
      queryClient,
      cancelForumQueries,
      findForumListEntry,
      updateForumListInAllCaches,
      updateForumThreadCache,
      defaultForumSortOrder,
      defaultForumSortDirection,
    ],
  );

  /**
   * Update isFavorite for a forum in all list and thread caches.
   * When favoriting, the entry is inserted into /forum/favorites in sorted order.
   * When unfavoriting, the entry is removed from /forum/favorites.
   */
  const updateFavorite = useCallback(
    (forumID: string, categoryID: string | undefined, newValue: boolean) =>
      updateToggleListCache(forumID, categoryID, newValue, 'isFavorite', FORUM_FAVORITES_ENDPOINT),
    [updateToggleListCache],
  );

  /**
   * Update isMuted for a forum in all list and thread caches.
   * When muting, the entry is inserted into /forum/mutes in sorted order.
   * When unmuting, the entry is removed from /forum/mutes.
   */
  const updateMute = useCallback(
    (forumID: string, categoryID: string | undefined, newValue: boolean) =>
      updateToggleListCache(forumID, categoryID, newValue, 'isMuted', FORUM_MUTES_ENDPOINT),
    [updateToggleListCache],
  );

  /**
   * Update isPinned for a forum in all list and thread caches.
   */
  const updatePinned = useCallback(
    (forumID: string, categoryID: string | undefined, newValue: boolean) => {
      cancelForumQueries(forumID, categoryID);
      updateForumListInAllCaches(forumID, categoryID, entry => ({
        ...entry,
        isPinned: newValue,
      }));
      updateForumThreadCache(forumID, page => ({...page, isPinned: newValue}));
    },
    [cancelForumQueries, updateForumListInAllCaches, updateForumThreadCache],
  );

  /**
   * Rename a forum thread in all list and thread caches.
   */
  const renameThread = useCallback(
    (forumID: string, categoryID: string | undefined, newTitle: string) => {
      updateForumListInAllCaches(forumID, categoryID, entry => ({...entry, title: newTitle}));
      updateForumThreadCache(forumID, page => ({...page, title: newTitle}));
    },
    [updateForumListInAllCaches, updateForumThreadCache],
  );

  /**
   * After a moderator-initiated forum rename, patch the forum moderation
   * cache: update the cached title and insert a synthetic ForumEditLogData
   * entry (the pre-edit snapshot). Uses the submitted title, not the public
   * ForumData — quarantined threads return {@link FORUM_QUARANTINED_TITLE}.
   * The server records the authoritative edit log entry; this keeps the
   * moderation screen in sync until the next refetch.
   */
  const renameThreadModeration = useCallback(
    (forumID: string, previousTitle: string, newTitle: string, editor: UserHeader) => {
      const newEdit: ForumEditLogData = {
        forumID,
        editID: uuidv4(),
        createdAt: new Date().toISOString(),
        author: editor,
        title: previousTitle,
      };
      queryClient.setQueriesData<ForumModerationData>({queryKey: [getForumModerationEndpoint(forumID)]}, oldData =>
        oldData ? {...oldData, title: newTitle, edits: [...oldData.edits, newEdit]} : oldData,
      );
    },
    [queryClient],
  );

  /**
   * After Set State on a forum thread, patch public list and thread caches
   * with the visible title (quarantine placeholder vs real) and isLocked.
   * Does not touch `/mod/forum/{id}`, which keeps the unmasked title.
   */
  const updateThreadVisibility = useCallback(
    (forumID: string, categoryID: string | undefined, status: ContentModerationStatus, realTitle: string) => {
      const title = publicForumTitle(realTitle, status);
      const isLocked = status === ContentModerationStatus.locked;
      updateForumListInAllCaches(forumID, categoryID, entry => ({...entry, title, isLocked}));
      updateForumThreadCache(forumID, page => ({...page, title, isLocked}));
    },
    [updateForumListInAllCaches, updateForumThreadCache],
  );

  /**
   * Toggle isPinned on a post across thread, search, and pinned posts caches.
   */
  const updatePostPin = useCallback(
    (postID: number, forumID: string | undefined, newValue: boolean) => {
      cancelQueriesWithData(queryClient, [FORUM_POST_SEARCH_ENDPOINT]);
      if (forumID) {
        cancelQueriesWithData(queryClient, [getForumThreadEndpoint(forumID)]);
        cancelQueriesWithData(queryClient, [getForumPinnedPostsEndpoint(forumID)]);
      }
      const updater = (post: PostData): PostData => ({...post, isPinned: newValue});
      updatePostInThreadCaches(postID, forumID, updater);
      updatePostInSearchCaches(postID, updater);
      if (forumID) {
        queryClient.setQueriesData<PostData[]>({queryKey: [getForumPinnedPostsEndpoint(forumID)]}, oldData => {
          if (!oldData) {
            return oldData;
          }
          if (newValue) {
            const threadEntries = queryClient.getQueriesData<InfiniteData<ForumData>>({
              queryKey: [getForumThreadEndpoint(forumID)],
            });
            let post: PostData | undefined;
            for (const [, data] of threadEntries) {
              for (const page of data?.pages ?? []) {
                post = page.posts.find(p => p.postID === postID);
                if (post) break;
              }
              if (post) break;
            }
            return post ? [...oldData, {...post, isPinned: true}] : oldData;
          }
          return oldData.filter(p => p.postID !== postID);
        });
      }
    },
    [queryClient, updatePostInThreadCaches, updatePostInSearchCaches],
  );

  /**
   * Toggle isBookmarked on a post across thread, search, and post detail caches.
   * Also inserts into (or removes from) the dedicated bookmarked-posts search
   * caches (FORUM_POST_SEARCH_ENDPOINT queries with `bookmarked: true`), which back
   * the Favorite Posts screen -- those are filtered lists, so a post not
   * already present in them won't be reached by the generic in-place update
   * above. The server sorts postSearchHandler results by postID descending
   * (newest post first, regardless of when it was bookmarked), so insertion
   * uses that same order rather than always prepending -- otherwise a
   * freshly-favorited older post would visibly jump position on next refetch.
   */
  const updatePostBookmark = useCallback(
    (post: PostData, forumID: string | undefined, newValue: boolean) => {
      const postID = post.postID;
      cancelQueriesWithData(queryClient, [FORUM_POST_SEARCH_ENDPOINT]);
      cancelQueriesWithData(queryClient, [getForumPostEndpoint(postID)]);
      if (forumID) {
        cancelQueriesWithData(queryClient, [getForumThreadEndpoint(forumID)]);
      }
      const updater = (p: PostData): PostData => ({...p, isBookmarked: newValue});
      updatePostInThreadCaches(postID, forumID, updater);
      updatePostInSearchCaches(postID, updater);
      queryClient.setQueriesData<PostDetailData>({queryKey: [getForumPostEndpoint(postID)]}, oldData =>
        oldData ? {...oldData, isBookmarked: newValue} : oldData,
      );

      const updatedPost = updater(post);
      const byPostIDDescending = (a: PostData, b: PostData) => b.postID - a.postID;
      for (const query of queryClient.getQueryCache().findAll({queryKey: [FORUM_POST_SEARCH_ENDPOINT]})) {
        const params = query.queryKey[1] as Record<string, unknown> | undefined;
        if (!params?.bookmarked) {
          continue;
        }
        queryClient.setQueryData<InfiniteData<PostSearchData>>(query.queryKey, oldData => {
          if (!oldData) {
            return oldData;
          }
          // Paginator totals are not adjusted here: FORUM_POST_SEARCH_ENDPOINT filters its results after the
          // database query, so its paginator is not an exact count of matching posts.
          if (newValue) {
            const alreadyExists = oldData.pages.some(page => page.posts.some(item => item.postID === postID));
            return alreadyExists
              ? oldData
              : sortedInsertIntoPages(oldData, postSearchAccessor, updatedPost, byPostIDDescending);
          }
          return filterItemsFromPages(oldData, postSearchAccessor, item => item.postID !== postID);
        });
      }
    },
    [queryClient, updatePostInThreadCaches, updatePostInSearchCaches],
  );

  /**
   * Apply a reaction change to a post in the thread, search, pinned and post detail caches. Each cache
   * is changed from its own reactions, so one that is a snapshot behind still ends up consistent.
   * `revision` is given when the change is a server response, so a stale one is ignored.
   */
  const applyPostReactions = useCallback(
    (
      postID: number,
      forumID: string | undefined,
      viewerID: string,
      updater: (reactions: ReactionData[]) => ReactionData[],
      revision?: number,
    ) => {
      cancelQueriesWithData(queryClient, [FORUM_POST_SEARCH_ENDPOINT]);
      cancelQueriesWithData(queryClient, [getForumPostEndpoint(postID)]);
      if (forumID) {
        cancelQueriesWithData(queryClient, [getForumThreadEndpoint(forumID)]);
        cancelQueriesWithData(queryClient, [getForumPinnedPostsEndpoint(forumID)]);
      }
      const postUpdater = (post: PostData): PostData =>
        withPostReactions(post, viewerID, updater(post.reactions), revision);
      updatePostInThreadCaches(postID, forumID, postUpdater);
      updatePostInSearchCaches(postID, postUpdater);
      queryClient.setQueriesData<PostDetailData>({queryKey: [getForumPostEndpoint(postID)]}, oldData =>
        oldData ? withPostDetailReactions(oldData, viewerID, updater(oldData.reactions), revision) : oldData,
      );
      if (forumID) {
        queryClient.setQueriesData<PostData[]>({queryKey: [getForumPinnedPostsEndpoint(forumID)]}, oldData =>
          oldData?.map(post => (post.postID === postID ? postUpdater(post) : post)),
        );
      }
    },
    [queryClient, updatePostInThreadCaches, updatePostInSearchCaches],
  );

  /**
   * Add or remove the user's like, laugh or love on a post, optimistically. Adding replaces the user's
   * other legacy reaction, as the server does. Cancels refetches that would overwrite it.
   */
  const updatePostReaction = useCallback(
    (postID: number, forumID: string | undefined, user: UserHeader, reaction: LikeType, active: boolean) => {
      applyPostReactions(postID, forumID, user.userID, reactions => withReaction(reactions, user, reaction, active));
    },
    [applyPostReactions],
  );

  /**
   * The legacy reactions a user holds on a post, read from the post detail cache. Taken before an
   * optimistic reaction so a rollback can put back exactly what was replaced. Empty when not cached.
   */
  const getPostReactionsHeld = useCallback(
    (postID: number, userID: string): LikeType[] => {
      const detail = queryClient.getQueriesData<PostDetailData>({queryKey: [getForumPostEndpoint(postID)]})[0]?.[1];
      return detail ? getUserLegacyReactions(detail.reactions, userID) : [];
    },
    [queryClient],
  );

  /**
   * Undo an optimistic reaction by setting the user's legacy reactions on a post back to `held`.
   */
  const restorePostReactions = useCallback(
    (postID: number, forumID: string | undefined, user: UserHeader, held: LikeType[]) => {
      applyPostReactions(postID, forumID, user.userID, reactions => withUserLegacyReactions(reactions, user, held));
    },
    [applyPostReactions],
  );

  /**
   * Write the reactions a reaction response returned: Swiftarr's own snapshot, which also carries
   * anything other users did meanwhile.
   */
  const setPostReactions = useCallback(
    (postID: number, forumID: string | undefined, viewerID: string, post: PostData) => {
      applyPostReactions(postID, forumID, viewerID, () => post.reactions, post.reactionRevision);
    },
    [applyPostReactions],
  );

  /**
   * Replace a PostData in thread, search, and post detail caches after an edit.
   */
  const updatePost = useCallback(
    (postID: number, forumID: string | undefined, updatedPost: PostData) => {
      const updater = (): PostData => updatedPost;
      updatePostInThreadCaches(postID, forumID, updater);
      updatePostInSearchCaches(postID, updater);
      queryClient.setQueriesData<PostDetailData>({queryKey: [getForumPostEndpoint(postID)]}, oldData =>
        oldData ? {...oldData, text: updatedPost.text, images: updatedPost.images} : oldData,
      );
    },
    [queryClient, updatePostInThreadCaches, updatePostInSearchCaches],
  );

  /**
   * After a moderator-initiated post edit, patch the forum post moderation
   * cache: update the cached PostDetailData's text/images and insert a
   * synthetic PostEditLogData entry (the pre-edit snapshot). Uses the
   * submitted content, not the public PostData — quarantined posts return
   * placeholder copy such as "this forum post is under moderator review".
   * The server records the authoritative edit log entry; this keeps the
   * moderation screen in sync until the next refetch.
   */
  const updatePostModeration = useCallback(
    (
      postID: number,
      previousPost: PostData,
      nextText: string,
      nextImages: string[] | undefined,
      editor: UserHeader,
    ) => {
      const newEdit: PostEditLogData = {
        postID,
        editID: uuidv4(),
        createdAt: new Date().toISOString(),
        author: editor,
        text: previousPost.text,
        images: previousPost.images,
      };
      queryClient.setQueriesData<ForumPostModerationData>(
        {queryKey: [getForumPostModerationEndpoint(postID)]},
        oldData =>
          oldData
            ? {
                ...oldData,
                forumPost: {...oldData.forumPost, text: nextText, images: nextImages},
                edits: [...oldData.edits, newEdit],
              }
            : oldData,
      );
    },
    [queryClient],
  );

  /**
   * Remove a post from thread, search, pinned posts, and post detail caches.
   * Decrements postCount in all forum list caches.
   */
  const deletePost = useCallback(
    (postID: number, forumID: string | undefined, categoryID: string | undefined) => {
      if (forumID) {
        updateForumThreadCache(forumID, page => ({
          ...page,
          posts: page.posts.filter(p => p.postID !== postID),
          paginator: page.paginator ? {...page.paginator, total: page.paginator.total - 1} : page.paginator,
        }));
        queryClient.setQueriesData<PostData[]>({queryKey: [getForumPinnedPostsEndpoint(forumID)]}, oldData =>
          oldData ? oldData.filter(p => p.postID !== postID) : oldData,
        );
        updateForumListInAllCaches(forumID, categoryID, entry => ({
          ...entry,
          ...applyDeletedPostCounts(entry.postCount, entry.readCount),
        }));
      }
      queryClient.setQueriesData<InfiniteData<PostSearchData>>({queryKey: [FORUM_POST_SEARCH_ENDPOINT]}, oldData =>
        oldData ? filterItemsFromPages(oldData, postSearchAccessor, p => p.postID !== postID) : oldData,
      );
      queryClient.removeQueries({queryKey: [getForumPostEndpoint(postID)]});
    },
    [queryClient, updateForumThreadCache, updateForumListInAllCaches],
  );

  /**
   * Remove a deleted thread from every list and drop its own caches, as after a moderator deletes it.
   * Removes the row from the search-style lists and the category list (lowering each paginator total),
   * lowers the thread count of its category in the category index, and removes the thread and pinned
   * posts caches that no screen is observing (an observed one is left to its screen's unmount; see below). Posts of the thread in the post search caches carry no forumID, so they stay until
   * those lists next refetch. Call it once per delete: the category index count is not idempotent.
   * @param forumID The deleted thread.
   * @param categoryID The category that held it.
   */
  const deleteThread = useCallback(
    (forumID: string, categoryID: string) => {
      cancelForumQueries(forumID, categoryID);
      for (const keyPrefix of forumSearchDataKeys) {
        queryClient.setQueriesData<InfiniteData<ForumSearchData>>({queryKey: [keyPrefix]}, oldData =>
          oldData ? removeThreadFromPages(oldData, forumSearchAccessor, forumID) : oldData,
        );
      }
      queryClient.setQueriesData<InfiniteData<CategoryData>>(
        {queryKey: [getForumCategoryEndpoint(categoryID)]},
        oldData => (oldData ? removeThreadFromPages(oldData, categoryAccessor, forumID) : oldData),
      );
      queryClient.setQueriesData<CategoryData[]>({queryKey: [FORUM_CATEGORIES_ENDPOINT]}, oldData =>
        oldData ? adjustCategoryThreadCount(oldData, categoryID, -1) : oldData,
      );
      // Remove only queries nobody is observing. Removing one a mounted screen observes (the thread screen
      // under the moderate screen) makes that observer refetch the deleted `/forum/:id` and raise a 404
      // snackbar. An observed query keeps its stale data until its screen unmounts and gcTime collects it.
      for (const endpoint of [getForumThreadEndpoint(forumID), getForumPinnedPostsEndpoint(forumID)]) {
        queryClient.removeQueries({queryKey: [endpoint], predicate: query => query.getObserversCount() === 0});
      }
    },
    [queryClient, cancelForumQueries],
  );

  /**
   * Move a thread to another category, as after a moderator changes its category. The row leaves every
   * cached list of the old category and enters those of the new one at the position that list's sort
   * gives it (a list the new row would only reach on a later page waits for that page). The category
   * index counts follow, and the `categoryID` of the row in every other list and of the thread cache
   * changes. Call it once per move: the category index counts are not idempotent.
   * @param forumID The moved thread.
   * @param fromCategoryID The category it was in.
   * @param toCategoryID The category it is now in.
   */
  const moveThread = useCallback(
    (forumID: string, fromCategoryID: string, toCategoryID: string) => {
      if (fromCategoryID === toCategoryID) {
        return;
      }
      cancelForumQueries(forumID, fromCategoryID);
      cancelQueriesWithData(queryClient, [getForumCategoryEndpoint(toCategoryID)]);
      // Read the row before the writes below remove it from the old category's caches.
      const found = findForumListEntry(forumID, fromCategoryID);
      const moved = found ? withThreadCategory(found, toCategoryID) : undefined;

      const idUpdater = (entry: ForumListData) =>
        entry.forumID === forumID ? withThreadCategory(entry, toCategoryID) : entry;
      for (const keyPrefix of forumSearchDataKeys) {
        queryClient.setQueriesData<InfiniteData<ForumSearchData>>({queryKey: [keyPrefix]}, oldData =>
          oldData ? updateItemsInPages(oldData, forumSearchAccessor, idUpdater) : oldData,
        );
      }
      updateForumThreadCache(forumID, page => ({...page, categoryID: toCategoryID}));

      queryClient.setQueriesData<InfiniteData<CategoryData>>(
        {queryKey: [getForumCategoryEndpoint(fromCategoryID)]},
        oldData => (oldData ? removeThreadFromPages(oldData, categoryAccessor, forumID) : oldData),
      );
      for (const query of queryClient.getQueryCache().findAll({queryKey: [getForumCategoryEndpoint(toCategoryID)]})) {
        queryClient.setQueryData<InfiniteData<CategoryData>>(query.queryKey, oldData => {
          if (!oldData) {
            return oldData;
          }
          const firstPage = oldData.pages[0];
          const {sort, direction} = extractSortParams(
            query.queryKey,
            query.queryKey[0] as string,
            {sort: defaultForumSortOrder, direction: defaultForumSortDirection},
            firstPage?.isEventCategory,
            firstPage?.defaultSort,
          );
          return insertThreadIntoCategoryPages(oldData, categoryAccessor, moved, (a, b) =>
            compareCategoryForumListData(a, b, sort, direction),
          );
        });
      }
      queryClient.setQueriesData<CategoryData[]>({queryKey: [FORUM_CATEGORIES_ENDPOINT]}, oldData =>
        oldData
          ? adjustCategoryThreadCount(adjustCategoryThreadCount(oldData, fromCategoryID, -1), toCategoryID, 1)
          : oldData,
      );
    },
    [
      queryClient,
      cancelForumQueries,
      findForumListEntry,
      updateForumThreadCache,
      defaultForumSortOrder,
      defaultForumSortDirection,
    ],
  );

  /**
   * After Set State on a forum post, patch the thread, pinned and post search caches with the text and
   * images the server shows for the new state (the quarantine placeholder vs the real content). The real
   * content comes from the moderation payload, which always holds it. The post detail cache is left
   * alone: moderators see the real content there in every state. Does not touch `/mod/forumpost/{id}`.
   */
  const updatePostVisibility = useCallback(
    (
      postID: number,
      forumID: string,
      status: ContentModerationStatus,
      realText: string,
      realImages: string[] | undefined,
    ) => {
      const text = publicForumPostText(realText, status);
      const images = publicForumPostImages(realImages, status);
      const updater = (post: PostData) => (post.postID === postID ? withPostContent(post, text, images) : post);
      updatePostInThreadCaches(postID, forumID, post => withPostContent(post, text, images));
      updatePostInSearchCaches(postID, post => withPostContent(post, text, images));
      queryClient.setQueriesData<PostData[]>({queryKey: [getForumPinnedPostsEndpoint(forumID)]}, oldData =>
        oldData ? oldData.map(updater) : oldData,
      );
    },
    [queryClient, updatePostInThreadCaches, updatePostInSearchCaches],
  );

  /**
   * Prepend a newly created forum thread to the category, recent, and owner
   * list caches. Also prepends the first post to the "your posts" cache.
   * Uses the server-authored creator/lastPoster so privileged creates (TT/mod) stay correct.
   */
  const createThread = useCallback(
    (createdForum: ForumData) => {
      const firstPost = createdForum.posts[0];
      const forumListData: ForumListData = {
        forumID: createdForum.forumID,
        categoryID: createdForum.categoryID,
        creator: createdForum.creator,
        title: createdForum.title,
        postCount: createdForum.posts.length,
        readCount: createdForum.posts.length,
        createdAt: firstPost?.createdAt ?? new Date().toISOString(),
        lastPoster: firstPost?.author ?? createdForum.creator,
        lastPostAt: firstPost?.createdAt,
        isLocked: createdForum.isLocked,
        isFavorite: createdForum.isFavorite,
        isMuted: createdForum.isMuted,
        isPinned: createdForum.isPinned,
      };

      // Pre-seed the thread detail cache so useForumThreadQuery(forumID) has data when navigating to the thread.
      queryClient.setQueriesData<InfiniteData<ForumData>>(
        {queryKey: [getForumThreadEndpoint(createdForum.forumID)]},
        oldData => {
          if (oldData) {
            return oldData;
          }
          return {
            pages: [createdForum],
            pageParams: [{start: createdForum.paginator.start, limit: createdForum.paginator.limit}],
          };
        },
      );

      // Insert into category cache with category-specific sorting.
      sortedUpsertInCategoryCaches(createdForum.categoryID, forumListData);

      // Increment forum count in the category detail infinite query (subtitle uses paginator.total).
      queryClient.setQueriesData<InfiniteData<CategoryData>>(
        {queryKey: [getForumCategoryEndpoint(createdForum.categoryID)]},
        oldData => {
          if (!oldData) {
            return oldData;
          }
          return {
            ...oldData,
            pages: oldData.pages.map(page =>
              page.paginator ? {...page, paginator: {...page.paginator, total: page.paginator.total + 1}} : page,
            ),
          };
        },
      );

      // Insert into /forum/owner with sorted insertion honoring sort order and direction.
      sortedInsertIntoSearchCaches(FORUM_OWNER_ENDPOINT, forumListData);

      // Insert into /forum/recent at the correct edge based on direction.
      moveForumToEdgeInSearchCaches(
        FORUM_RECENT_ENDPOINT,
        () => false,
        entry => entry,
        {
          onNotFound: (oldData, edge) => insertAtEdge(oldData, forumSearchAccessor, forumListData, edge),
        },
      );

      // Increment thread count in the /forum/categories list cache.
      queryClient.setQueriesData<CategoryData[]>({queryKey: [FORUM_CATEGORIES_ENDPOINT]}, oldData => {
        if (!oldData) {
          return oldData;
        }
        return oldData.map(category =>
          category.categoryID === createdForum.categoryID
            ? {...category, paginator: {...category.paginator, total: category.paginator.total + 1}}
            : category,
        );
      });

      // Prepend the first post to "your posts" (byself) PostSearchData cache.
      if (firstPost) {
        prependToByselfPostSearch(firstPost);
      }
    },
    [
      queryClient,
      sortedUpsertInCategoryCaches,
      sortedInsertIntoSearchCaches,
      moveForumToEdgeInSearchCaches,
      prependToByselfPostSearch,
    ],
  );

  return {
    appendPost,
    createThread,
    deletePost,
    deleteThread,
    invalidateForum,
    markRead,
    moveThread,
    renameThread,
    renameThreadModeration,
    updateFavorite,
    updateMute,
    updatePinned,
    updatePost,
    updatePostBookmark,
    invalidatePost,
    updatePostReaction,
    getPostReactionsHeld,
    restorePostReactions,
    setPostReactions,
    updatePostModeration,
    updatePostPin,
    updatePostVisibility,
    updateThreadVisibility,
  };
};
