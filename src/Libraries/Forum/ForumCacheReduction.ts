import type {InfiniteData} from '@tanstack/react-query';

import {ForumSort, ForumSortDirection} from '#src/Enums/ForumSortFilter';
import {LikeType} from '#src/Enums/LikeType';
import {
  adjustPaginatorTotal,
  filterItemsFromPages,
  findInPages,
  insertSortedWithinLoaded,
  type PageItemAccessor,
} from '#src/Libraries/CacheReduction';
import {
  FORUM_FAVORITES_ENDPOINT,
  FORUM_MUTES_ENDPOINT,
  FORUM_OWNER_ENDPOINT,
  FORUM_RECENT_ENDPOINT,
  FORUM_UNREAD_ENDPOINT,
  isForumCategoryEndpoint,
} from '#src/Queries/Forum/ForumCacheKeys';
import type {
  CategoryData,
  ForumListData,
  PostData,
  PostDetailData,
  ReactionData,
  UserHeader,
} from '#src/Structs/ControllerStructs';

/**
 * Returns the API's default sort for an endpoint when no explicit sort param is provided.
 */
export const getApiDefaultSort = (endpoint: string, isEventCategory?: boolean, defaultSort?: ForumSort): ForumSort => {
  if (isForumCategoryEndpoint(endpoint)) {
    return defaultSort ?? (isEventCategory ? ForumSort.event : ForumSort.update);
  }
  switch (endpoint) {
    case FORUM_OWNER_ENDPOINT:
      return ForumSort.title;
    case FORUM_FAVORITES_ENDPOINT:
    case FORUM_MUTES_ENDPOINT:
    case FORUM_RECENT_ENDPOINT:
    case FORUM_UNREAD_ENDPOINT:
      return ForumSort.update;
    default:
      return ForumSort.title;
  }
};

/**
 * Returns the effective sort direction. When userDirection is undefined,
 * falls back to the API default: ascending for title/event, descending for update/create.
 */
export const getEffectiveDirection = (sort: ForumSort, userDirection?: ForumSortDirection): ForumSortDirection => {
  if (userDirection) {
    return userDirection;
  }
  switch (sort) {
    case ForumSort.title:
    case ForumSort.event:
      return ForumSortDirection.ascending;
    default:
      return ForumSortDirection.descending;
  }
};

/**
 * Ascending comparator for two ForumListData entries based on a ForumSort field.
 */
export const compareForumListData = (a: ForumListData, b: ForumListData, sort: ForumSort): number => {
  switch (sort) {
    case ForumSort.title:
      return a.title.localeCompare(b.title);
    case ForumSort.update:
      return (a.lastPostAt ?? '').localeCompare(b.lastPostAt ?? '');
    case ForumSort.create:
      return a.createdAt.localeCompare(b.createdAt);
    case ForumSort.event: {
      const cmp = (a.eventTime ?? '').localeCompare(b.eventTime ?? '');
      if (cmp !== 0) return cmp;
      return a.title.localeCompare(b.title);
    }
  }
};

/**
 * Comparator for category forum lists. Applies the API's priority sorts
 * (isMuted descending, isPinned descending) before the field-level sort with direction.
 */
export const compareCategoryForumListData = (
  a: ForumListData,
  b: ForumListData,
  sort: ForumSort,
  direction: ForumSortDirection,
): number => {
  const mutedA = a.isMuted ? 1 : 0;
  const mutedB = b.isMuted ? 1 : 0;
  if (mutedA !== mutedB) {
    return mutedB - mutedA;
  }
  const pinnedA = a.isPinned ? 1 : 0;
  const pinnedB = b.isPinned ? 1 : 0;
  if (pinnedA !== pinnedB) {
    return pinnedB - pinnedA;
  }
  const cmp = compareForumListData(a, b, sort);
  return direction === ForumSortDirection.ascending ? cmp : -cmp;
};

/**
 * Build a directional comparator from a base ascending sort and a direction.
 */
export const buildDirectionalComparator = (
  sort: ForumSort,
  direction: ForumSortDirection,
): ((a: ForumListData, b: ForumListData) => number) => {
  return (a, b) => {
    const cmp = compareForumListData(a, b, sort);
    return direction === ForumSortDirection.ascending ? cmp : -cmp;
  };
};

/**
 * Extract effective sort and direction from a query's key params with user-preference defaults.
 */
export const extractSortParams = (
  queryKey: readonly unknown[],
  endpoint: string,
  defaults: {sort?: ForumSort; direction?: ForumSortDirection},
  isEventCategory?: boolean,
  defaultSort?: ForumSort,
): {sort: ForumSort; direction: ForumSortDirection} => {
  const params = queryKey[1] as Record<string, string> | undefined;
  const sort =
    (params?.sort as ForumSort) ?? defaults.sort ?? getApiDefaultSort(endpoint, isEventCategory, defaultSort);
  const direction = getEffectiveDirection(sort, (params?.order as ForumSortDirection) ?? defaults.direction);
  return {sort, direction};
};

/**
 * The emoji Swiftarr stores for each legacy `LikeType` reaction. The like, laugh and love buttons are
 * these three reactions of the emoji reaction model; they are the only reactions the app puts on a post.
 */
export const LEGACY_REACTION_EMOJI: Record<LikeType, string> = {
  [LikeType.laugh]: '😆',
  [LikeType.like]: '👍',
  [LikeType.love]: '❤️',
};

/** Order Swiftarr resolves a user's single legacy reaction in (`userLike`) when they hold several. */
const LEGACY_USERLIKE_ORDER: LikeType[] = [LikeType.like, LikeType.laugh, LikeType.love];

/** The legacy reactions a user holds on a post, in `LEGACY_USERLIKE_ORDER`. */
export const getUserLegacyReactions = (reactions: ReactionData[], userID: string): LikeType[] =>
  LEGACY_USERLIKE_ORDER.filter(likeType =>
    reactions.some(
      group => group.reaction === LEGACY_REACTION_EMOJI[likeType] && group.users.some(user => user.userID === userID),
    ),
  );

/**
 * Set exactly which legacy reactions `user` holds. Other users' reactions, and the user's own
 * non-legacy reactions, are untouched. A group that loses its last user is dropped; a group the user
 * newly joins is appended, since Swiftarr's chip order is not known to the client. Returns the same
 * array when nothing changes.
 */
export const withUserLegacyReactions = (
  reactions: ReactionData[],
  user: UserHeader,
  held: LikeType[],
): ReactionData[] => {
  const current = getUserLegacyReactions(reactions, user.userID);
  if (current.length === held.length && current.every(likeType => held.includes(likeType))) {
    return reactions;
  }
  const legacyEmoji = new Set(Object.values(LEGACY_REACTION_EMOJI));
  const heldEmoji = new Set(held.map(likeType => LEGACY_REACTION_EMOJI[likeType]));
  const next = reactions
    .map(group => {
      if (!legacyEmoji.has(group.reaction)) {
        return group;
      }
      const others = group.users.filter(existing => existing.userID !== user.userID);
      return {...group, users: heldEmoji.has(group.reaction) ? [...others, user] : others};
    })
    .filter(group => group.users.length > 0);
  for (const emoji of heldEmoji) {
    if (!next.some(group => group.reaction === emoji)) {
      next.push({reaction: emoji, users: [user]});
    }
  }
  return next;
};

/**
 * Add or remove one legacy reaction for a user, as Swiftarr's `like`, `laugh` and `love` routes do:
 * adding replaces whichever other legacy reaction the user held, removing drops only that one.
 */
export const withReaction = (
  reactions: ReactionData[],
  user: UserHeader,
  reaction: LikeType,
  active: boolean,
): ReactionData[] => {
  const held = active
    ? [reaction]
    : getUserLegacyReactions(reactions, user.userID).filter(likeType => likeType !== reaction);
  return withUserLegacyReactions(reactions, user, held);
};

/** Number of users across the three legacy reactions, which is `PostData.likeCount`. */
export const getLegacyLikeCount = (reactions: ReactionData[]): number =>
  Object.values(LEGACY_REACTION_EMOJI).reduce(
    (total, emoji) => total + (reactions.find(group => group.reaction === emoji)?.users.length ?? 0),
    0,
  );

/** The users who hold one legacy reaction, which is `PostDetailData.likes`, `laughs` and `loves`. */
const getLegacyUsers = (reactions: ReactionData[], likeType: LikeType): UserHeader[] =>
  reactions.find(group => group.reaction === LEGACY_REACTION_EMOJI[likeType])?.users ?? [];

/**
 * Give a thread or search post new reactions, and the legacy fields derived from them (`likeCount`,
 * `userLike`) for the viewer. When `revision` is given and the post already holds a newer snapshot,
 * the post is returned unchanged (a stale response).
 */
export const withPostReactions = (
  post: PostData,
  viewerID: string,
  reactions: ReactionData[],
  revision?: number,
): PostData => {
  if (
    (revision !== undefined && post.reactionRevision > revision) ||
    (reactions === post.reactions && revision === undefined)
  ) {
    return post;
  }
  const userLike = getUserLegacyReactions(reactions, viewerID)[0];
  return {
    ...post,
    reactions,
    likeCount: getLegacyLikeCount(reactions),
    userLike,
    reactionRevision: revision ?? post.reactionRevision,
  };
};

/** `withPostReactions` for the post detail, whose legacy fields are the `likes`, `laughs` and `loves` user lists. */
export const withPostDetailReactions = (
  post: PostDetailData,
  viewerID: string,
  reactions: ReactionData[],
  revision?: number,
): PostDetailData => {
  if (
    (revision !== undefined && post.reactionRevision > revision) ||
    (reactions === post.reactions && revision === undefined)
  ) {
    return post;
  }
  return {
    ...post,
    reactions,
    userLike: getUserLegacyReactions(reactions, viewerID)[0],
    likes: getLegacyUsers(reactions, LikeType.like),
    laughs: getLegacyUsers(reactions, LikeType.laugh),
    loves: getLegacyUsers(reactions, LikeType.love),
    reactionRevision: revision ?? post.reactionRevision,
  };
};

/**
 * Remove a thread from every page of a thread list (a search-style list or a category list) and lower
 * the paginator total by the number of rows actually removed, so `getNextPageParam` does not skip a row.
 * Returns the same reference when the list does not hold the thread, which also makes a repeat a no-op.
 */
export const removeThreadFromPages = <TPage extends {paginator: {total: number}}>(
  data: InfiniteData<TPage>,
  accessor: PageItemAccessor<TPage, ForumListData>,
  forumID: string,
): InfiniteData<TPage> => {
  if (!findInPages(data, accessor, thread => thread.forumID === forumID)) {
    return data;
  }
  const filtered = filterItemsFromPages(data, accessor, thread => thread.forumID !== forumID);
  return adjustPaginatorTotal(filtered, -1);
};

/**
 * Insert a thread into a category list at its sorted position, for a thread moved in from another
 * category. Uses `insertSortedWithinLoaded`, so a thread that sorts after every loaded row of a list
 * with more pages is left for its page to deliver; the total is raised either way. Returns the same
 * reference when the list already holds the thread. Without an `entry` (the thread was in no cache) only
 * the total is raised.
 */
export const insertThreadIntoCategoryPages = (
  data: InfiniteData<CategoryData>,
  accessor: PageItemAccessor<CategoryData, ForumListData>,
  entry: ForumListData | undefined,
  compareFn: (a: ForumListData, b: ForumListData) => number,
): InfiniteData<CategoryData> => {
  if (entry && findInPages(data, accessor, thread => thread.forumID === entry.forumID)) {
    return data;
  }
  if (!entry || data.pages.length === 0) {
    return adjustPaginatorTotal(data, 1);
  }
  return insertSortedWithinLoaded(data, accessor, entry, compareFn);
};

/**
 * Add `delta` to the thread count of one category in the category index (`/forum/categories`, whose
 * `paginator.total` is the number of threads in the category). Returns the same reference when the
 * category is absent.
 */
export const adjustCategoryThreadCount = (
  categories: CategoryData[],
  categoryID: string,
  delta: number,
): CategoryData[] => {
  if (!categories.some(category => category.categoryID === categoryID)) {
    return categories;
  }
  return categories.map(category =>
    category.categoryID === categoryID
      ? {...category, paginator: {...category.paginator, total: Math.max(0, category.paginator.total + delta)}}
      : category,
  );
};

/** A thread list entry moved to another category. */
export const withThreadCategory = (entry: ForumListData, categoryID: string): ForumListData =>
  entry.categoryID === categoryID ? entry : {...entry, categoryID};

/**
 * Give a post the text and images the thread and search endpoints show for its moderation state, as
 * after Set State quarantines or restores it. Returns the same reference when nothing changes.
 */
export const withPostContent = (post: PostData, text: string, images: string[] | undefined): PostData =>
  post.text === text && post.images === images ? post : {...post, text, images};
