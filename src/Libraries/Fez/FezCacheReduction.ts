import type {InfiniteData} from '@tanstack/react-query';

import type {FezType} from '#src/Enums/FezType';
import {FezTypeHelpers} from '#src/Helpers/Enums/FezTypeHelpers';
import {
  adjustPaginatorTotal,
  filterItemsFromPages,
  insertAtEdge,
  type PageItemAccessor,
  sortedInsertIntoPages,
} from '#src/Libraries/CacheReduction';
import {applyDeletedPostCounts} from '#src/Libraries/UnreadCounts';
import type {FezData, FezListData, FezPostData, ReactionData} from '#src/Structs/ControllerStructs';

/** Accessor for `FezListData` pages. */
export const fezListAccessor: PageItemAccessor<FezListData, FezData> = {
  get: page => page.fezzes,
  set: (page, items) => ({...page, fezzes: items}),
};

/**
 * Remove a fez from every page of a list cache and lower the paginator total by the number of rows
 * actually removed, so `getNextPageParam` does not skip a row after the removal.
 */
export const removeFezFromPages = (data: InfiniteData<FezListData>, fezID: string): InfiniteData<FezListData> => {
  const filtered = filterItemsFromPages(data, fezListAccessor, entry => entry.fezID !== fezID);
  const countRows = (d: InfiniteData<FezListData>) => d.pages.reduce((sum, page) => sum + page.fezzes.length, 0);
  return adjustPaginatorTotal(filtered, countRows(filtered) - countRows(data));
};

/**
 * Prepend a fez to a list cache and raise the paginator total by one. Callers check `findInPages`
 * first: inserting a fez the list already holds would drift the total.
 */
export const insertFezAtStart = (data: InfiniteData<FezListData>, fez: FezData): InfiniteData<FezListData> =>
  adjustPaginatorTotal(insertAtEdge(data, fezListAccessor, fez, 'start'), 1);

/**
 * Insert a fez into a list cache at its sorted position and raise the paginator total by one.
 * Callers check `findInPages` first, as with `insertFezAtStart`.
 */
export const insertFezSorted = (
  data: InfiniteData<FezListData>,
  fez: FezData,
  compareFn: (a: FezData, b: FezData) => number,
): InfiniteData<FezListData> => adjustPaginatorTotal(sortedInsertIntoPages(data, fezListAccessor, fez, compareFn), 1);

/** `/fez/open` sort: `startTime` ascending. */
export const startTimeAscComparator = (a: FezData, b: FezData): number =>
  (a.startTime ?? '').localeCompare(b.startTime ?? '');

/**
 * Joined list sort: unmuted first, muted last, then lastModificationTime descending.
 * Matches the API which sorts isMuted ASC (NULL/false before true), then updatedAt DESC.
 */
export const joinedSortComparator = (a: FezData, b: FezData): number => {
  const muteCompare = (a.members?.isMuted ? 1 : 0) - (b.members?.isMuted ? 1 : 0);
  if (muteCompare !== 0) {
    return muteCompare;
  }
  return (b.lastModificationTime ?? '').localeCompare(a.lastModificationTime ?? '');
};

/** True if the list cache (query params) is intended to contain fezzes of this type. */
export const listParamsIncludeFezType = (params: Record<string, unknown> | undefined, fezType: FezType): boolean => {
  if (!params || typeof params !== 'object') {
    return true;
  }
  const typeParam = params.type;
  if (typeParam !== undefined) {
    const allowed = Array.isArray(typeParam) ? (typeParam as FezType[]) : [typeParam as FezType];
    if (!allowed.includes(fezType)) {
      return false;
    }
  }
  const excludeParam = params.excludetype;
  if (excludeParam !== undefined) {
    const excluded = Array.isArray(excludeParam) ? (excludeParam as FezType[]) : [excludeParam as FezType];
    if (excluded.includes(fezType)) {
      return false;
    }
  }
  const lfgOnly = params.lfgtypes;
  if (lfgOnly) {
    if (!FezTypeHelpers.isLFGType(fezType)) {
      return false;
    }
  }
  return true;
};

/**
 * True if a list cache (query params) is intended to contain this fez, by type and cruise day.
 * Fez list queries use a 0-based "cruiseday" param while calcCruiseDayTime returns a 1-based
 * cruiseDay, so they are aligned before comparing.
 */
export const listParamsIncludeFez = (
  params: Record<string, unknown> | undefined,
  fez: FezData,
  fezCruiseDay: number | undefined,
): boolean => {
  if (!listParamsIncludeFezType(params, fez.fezType)) {
    return false;
  }
  const cruiseDayParam = params?.cruiseday as number | string | undefined;
  return cruiseDayParam === undefined || fezCruiseDay === undefined || Number(cruiseDayParam) + 1 === fezCruiseDay;
};

/** True if the list cache (query params) is a favorites-only cache (?favorite=true). */
export const listParamsAreFavoritesOnly = (params: Record<string, unknown> | undefined): boolean => {
  if (!params || typeof params !== 'object') {
    return false;
  }
  return params.favorite === true || params.favorite === 'true';
};

/**
 * Remove a deleted post from a fez. Drops it from `members.posts` and lowers the post count, the
 * clamped read count and the posts paginator total, so a list entry (which carries the counts but no
 * posts) and a detail page are treated alike. A fez the user is not a member of has no `members` and is
 * returned unchanged.
 */
export const withoutFezPost = (fez: FezData, postID: number): FezData => {
  const members = fez.members;
  if (!members) {
    return fez;
  }
  return {
    ...fez,
    members: {
      ...members,
      ...applyDeletedPostCounts(members.postCount, members.readCount),
      ...(members.posts && {posts: members.posts.filter(post => post.postID !== postID)}),
      ...(members.paginator && {
        paginator: {...members.paginator, total: Math.max(0, members.paginator.total - 1)},
      }),
    },
  };
};

/**
 * Remove a user from a fez's participants and waiting list and lower `participantCount` (which counts both). Returns the
 * same reference when the fez carries a member list that no longer holds the user, so applying it twice
 * cannot lower the count twice. Without `members` (a fez the viewer has not joined) the count is
 * lowered, since the server only confirms a removal that happened.
 */
export const withoutFezParticipant = (fez: FezData, userID: string): FezData => {
  const members = fez.members;
  if (!members) {
    return {...fez, participantCount: Math.max(0, fez.participantCount - 1)};
  }
  const isParticipant = members.participants.some(user => user.userID === userID);
  const isWaiting = members.waitingList.some(user => user.userID === userID);
  if (!isParticipant && !isWaiting) {
    return fez;
  }
  return {
    ...fez,
    participantCount: Math.max(0, fez.participantCount - 1),
    members: {
      ...members,
      participants: members.participants.filter(user => user.userID !== userID),
      waitingList: members.waitingList.filter(user => user.userID !== userID),
    },
  };
};

/**
 * Replace the text and image of one post in a fez's loaded posts, as when Set State quarantines or
 * restores it. Returns the same reference when the fez does not hold the post.
 */
export const withFezPostContent = (fez: FezData, postID: number, text: string, image: string | undefined): FezData => {
  const posts = fez.members?.posts;
  if (!fez.members || !posts?.some(post => post.postID === postID)) {
    return fez;
  }
  const patch = (post: FezPostData): FezPostData => (post.postID === postID ? {...post, text, image} : post);
  return {...fez, members: {...fez.members, posts: posts.map(patch)}};
};

/**
 * Give one post in a fez's loaded posts new reactions. `updater` gets the post's current reactions, so
 * an optimistic change applies to whatever the cache holds. When `revision` is given (a server
 * snapshot) and the post already holds a newer one, the post is left alone. Returns the same reference
 * when the fez does not hold the post or nothing changes. Unread and post counts are never touched.
 */
export const withFezPostReactions = (
  fez: FezData,
  postID: number,
  updater: (reactions: ReactionData[]) => ReactionData[],
  revision?: number,
): FezData => {
  const posts = fez.members?.posts;
  const post = posts?.find(item => item.postID === postID);
  if (!fez.members || !posts || !post || (revision !== undefined && post.reactionRevision > revision)) {
    return fez;
  }
  const reactions = updater(post.reactions);
  if (reactions === post.reactions && revision === undefined) {
    return fez;
  }
  const updated: FezPostData = {...post, reactions, reactionRevision: revision ?? post.reactionRevision};
  return {...fez, members: {...fez.members, posts: posts.map(item => (item === post ? updated : item))}};
};

/**
 * TRUE when a membership change takes the fez out of the user's lists, so it goes from every one of them.
 * An LFG stays visible to people who aren't in it. Leaving a seamail or private event always counts, because a
 * moderator's response still has members. Without leaving, a seamail with none may just be a moderator's view.
 */
export const membershipChangeHidesFez = (fez: FezData, action?: 'join' | 'unjoin'): boolean =>
  (FezTypeHelpers.isPrivateEventType(fez.fezType) && (!fez.members || action === 'unjoin')) ||
  (FezTypeHelpers.isSeamailType(fez.fezType) && action === 'unjoin');
