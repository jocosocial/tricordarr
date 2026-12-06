import type {QueryKey} from '@tanstack/react-query';

import type {FezListEndpoints} from '#src/Types';

/** Endpoint, and so cache key prefix, of the fezzes (Seamail, LFG, private events) the user has joined. */
export const FEZ_JOINED_ENDPOINT = '/fez/joined';

/** Endpoint, and so cache key prefix, of the fezzes the user created. */
export const FEZ_OWNER_ENDPOINT = '/fez/owner';

/** Endpoint, and so cache key prefix, of the open LFGs anyone may join. */
export const FEZ_OPEN_ENDPOINT = '/fez/open';

/** Endpoint, and so cache key prefix, of the fezzes the user was once in and left. */
export const FEZ_FORMER_ENDPOINT = '/fez/former';

/** Endpoint, and so cache key prefix, of a fez list. */
export const getFezListEndpoint = (endpoint: FezListEndpoints): string => `/fez/${endpoint}`;

/** Every fez list endpoint. */
export const FEZ_LIST_ENDPOINTS: readonly string[] = [
  FEZ_JOINED_ENDPOINT,
  FEZ_OWNER_ENDPOINT,
  FEZ_OPEN_ENDPOINT,
  FEZ_FORMER_ENDPOINT,
];

/** Every fez list endpoint other than the joined list, which holds the member-specific fields. */
export const FEZ_NON_JOINED_LIST_ENDPOINTS: readonly string[] = [
  FEZ_OWNER_ENDPOINT,
  FEZ_OPEN_ENDPOINT,
  FEZ_FORMER_ENDPOINT,
];

/** Only the joined and owner lists accept `?favorite=true` upstream. */
export const FEZ_FAVORITE_FILTERABLE_ENDPOINTS: readonly string[] = [FEZ_JOINED_ENDPOINT, FEZ_OWNER_ENDPOINT];

/** Endpoint, and so cache key prefix, of one fez's detail query. */
export const getFezEndpoint = (fezID: string): string => `/fez/${fezID}`;

/**
 * React Query keys of every fez list. Invalidation is an escape hatch for rollback and desync only:
 * successful mutations go through `useFezCacheReducer`. The detail key, `[getFezEndpoint(fezID)]`, is
 * left out on purpose: its GET marks the chat read, so it is never invalidated with `refetchType: 'all'`.
 */
export const getFezListCacheKeys = (): QueryKey[] => FEZ_LIST_ENDPOINTS.map(endpoint => [endpoint]);
