import type {QueryKey} from '@tanstack/react-query';

/** Endpoint, and so cache key prefix, of the public list of visible locations. */
export const LOCATIONS_ENDPOINT = '/locations';

/**
 * React Query keys of the public location list. Locations change only when TwitarrTeam edits them or syncs
 * with Sched, so the admin mutations invalidate this (see `getAdminLocationCacheKeys`).
 */
export const getLocationCacheKeys = (): QueryKey[] => [[LOCATIONS_ENDPOINT]];
