import type {QueryKey} from '@tanstack/react-query';

import type {UserRelationMode} from '#src/Queries/Users/UserRelationConstants';
import type {KeywordType} from '#src/Types';

/** Endpoint, and so cache key prefix, of the current user's own `ProfilePublicData`. */
export const USER_PROFILE_ENDPOINT = '/user/profile';

/** Endpoint, and so cache key prefix, of the current user's `CurrentUserData`. */
export const USER_WHOAMI_ENDPOINT = '/user/whoami';

/** Endpoint of another user's `ProfilePublicData`. Also holds the viewer's `isFavorite` and `note` for them. */
export const getUserProfileEndpoint = (userID: string): string => `/users/${userID}/profile`;

/** Endpoint of a user's `UserHeader`. */
export const getUserHeaderEndpoint = (userID: string): string => `/users/${userID}`;

/** Endpoint of the exact-username lookup, which returns a `UserHeader`. */
export const getUserFindEndpoint = (username: string): string => `${USER_FIND_ENDPOINT_PREFIX}${username}`;

/** Leading part of every partial-name user search endpoint. Which search a cache holds is not known to the search bar. */
export const USER_MATCH_ENDPOINT_PREFIX = '/users/match/allnames/';

/** Leading part of every exact-username lookup endpoint. */
export const USER_FIND_ENDPOINT_PREFIX = '/users/find/';

/** Endpoint of the partial-name user search. */
export const getUserMatchEndpoint = (searchQuery: string): string => `${USER_MATCH_ENDPOINT_PREFIX}${searchQuery}`;

/** Whether `endpoint` is a transient user search (partial-name match or exact-username lookup). */
export const isUserSearchEndpoint = (endpoint: string): boolean =>
  endpoint.startsWith(USER_MATCH_ENDPOINT_PREFIX) || endpoint.startsWith(USER_FIND_ENDPOINT_PREFIX);

/** Endpoint, and so cache key prefix, of the current user's alert or mute keyword list. */
export const getUserKeywordEndpoint = (keywordType: KeywordType): string => `/user/${keywordType}`;

/** Endpoint, and so cache key prefix, of each relation list (favorites, blocks, mutes). */
export const USER_RELATION_ENDPOINTS: Record<UserRelationMode, string> = {
  favorite: '/users/favorites',
  block: '/users/blocks',
  mute: '/users/mutes',
};

/**
 * Partial query key for a relation list. Matches the key shape used by useTokenAuthQuery
 * ([endpoint, queryParams, ...queryKeyExtraData]) so setQueriesData can update the list cache.
 */
export const getRelationListQueryKey = (mode: UserRelationMode): QueryKey => [USER_RELATION_ENDPOINTS[mode]];

/**
 * React Query keys to invalidate for a user. Invalidation is an escape hatch for rollback and
 * desync only: successful mutations go through `useUserCacheReducer`.
 *
 * @param header When set, also includes that user's profile and username lookup.
 * @param modes The relation lists to include. Defaults to all three.
 */
export const getUserCacheKeys = ({
  header,
  modes = ['favorite', 'block', 'mute'],
}: {
  header?: {userID: string; username: string};
  modes?: UserRelationMode[];
} = {}): QueryKey[] => {
  const keys: QueryKey[] = [[USER_PROFILE_ENDPOINT]];
  if (header) {
    keys.push([getUserProfileEndpoint(header.userID)]);
    keys.push([getUserFindEndpoint(header.username)]);
  }
  return keys.concat(modes.map(getRelationListQueryKey));
};
