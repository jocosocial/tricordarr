import type {QueryKey} from '@tanstack/react-query';

/** Endpoint, and so cache key prefix, of the list of forum categories. */
export const FORUM_CATEGORIES_ENDPOINT = '/forum/categories';

/** Endpoint of the thread list of one forum category. */
export const getForumCategoryEndpoint = (categoryID: string): string => `/forum/categories/${categoryID}`;

/** Whether `endpoint` is the thread list of some category, whichever one. */
export const isForumCategoryEndpoint = (endpoint: string): boolean =>
  endpoint.startsWith(`${FORUM_CATEGORIES_ENDPOINT}/`);

/** Endpoint, and so cache key prefix, of the thread search. */
export const FORUM_SEARCH_ENDPOINT = '/forum/search';

/** Endpoint, and so cache key prefix, of the threads the user created. */
export const FORUM_OWNER_ENDPOINT = '/forum/owner';

/** Endpoint, and so cache key prefix, of the user's favorite threads. */
export const FORUM_FAVORITES_ENDPOINT = '/forum/favorites';

/** Endpoint, and so cache key prefix, of the user's muted threads. */
export const FORUM_MUTES_ENDPOINT = '/forum/mutes';

/** Endpoint, and so cache key prefix, of the threads the user recently marked read. */
export const FORUM_RECENT_ENDPOINT = '/forum/recent';

/** Endpoint, and so cache key prefix, of the threads with unread posts. */
export const FORUM_UNREAD_ENDPOINT = '/forum/unread';

/**
 * Endpoint, and so cache key prefix, of a thread-list relation: `owner`, `favorites`, `mutes`, `recent`
 * or `unread`. Each has its own constant above.
 */
export const getForumRelationEndpoint = (relation: string): string => `/forum/${relation}`;

/** Every list cache whose pages are `ForumSearchData` (each holds `forumThreads`). */
export const FORUM_SEARCH_DATA_ENDPOINTS: readonly string[] = [
  FORUM_SEARCH_ENDPOINT,
  FORUM_FAVORITES_ENDPOINT,
  FORUM_MUTES_ENDPOINT,
  FORUM_UNREAD_ENDPOINT,
  FORUM_OWNER_ENDPOINT,
  FORUM_RECENT_ENDPOINT,
];

/** Endpoint, and so cache key prefix, of the post search. */
export const FORUM_POST_SEARCH_ENDPOINT = '/forum/post/search';

/** Endpoint, and so cache key prefix, of one thread (its posts, paginated). */
export const getForumThreadEndpoint = (forumID: string): string => `/forum/${forumID}`;

/** Endpoint of a thread looked up by one of its post IDs. */
export const getForumThreadByPostEndpoint = (postID: string | number): string => `/forum/post/${postID}/forum`;

/** Whether `endpoint` is a thread looked up by a post ID, whichever post. */
export const isForumThreadByPostEndpoint = (endpoint: string): boolean => /^\/forum\/post\/\d+\/forum$/.test(endpoint);

/** Endpoint of a thread's pinned posts. */
export const getForumPinnedPostsEndpoint = (forumID: string): string => `/forum/${forumID}/pinnedposts`;

/** Endpoint, and so cache key prefix, of one post's detail. */
export const getForumPostEndpoint = (postID: string | number): string => `/forum/post/${postID}`;

/**
 * React Query keys of the forum thread lists. Invalidation is an escape hatch for rollback and desync
 * only: successful mutations go through `useForumCacheReducer`.
 *
 * @param forumID When set, also includes that thread.
 * @param categoryID When set, also includes that category's thread list.
 */
export const getForumCacheKeys = ({forumID, categoryID}: {forumID?: string; categoryID?: string} = {}): QueryKey[] => {
  const keys: QueryKey[] = FORUM_SEARCH_DATA_ENDPOINTS.map(endpoint => [endpoint]);
  if (forumID) {
    keys.push([getForumThreadEndpoint(forumID)]);
  }
  if (categoryID) {
    keys.push([getForumCategoryEndpoint(categoryID)]);
  }
  return keys;
};
