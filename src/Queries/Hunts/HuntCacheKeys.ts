import type {QueryKey} from '@tanstack/react-query';

/**
 * React Query key helpers for hunts.
 *
 * Prefix-matching is per array element, not string prefix: `['/hunts']` does
 * not match `['/hunts/puzzles/:id']` or `['/hunts/:id']`. Callers must pick
 * the helper that matches the data they actually changed.
 */

/** Endpoint, and so cache key prefix, of the list of hunts. */
export const HUNT_LIST_ENDPOINT = '/hunts';

/** Endpoint of one hunt's consumer detail query. */
export const getHuntEndpoint = (huntID: string): string => `/hunts/${huntID}`;

/** Endpoint of one hunt's admin detail query. */
export const getHuntAdminEndpoint = (huntID: string): string => `/hunts/${huntID}/admin`;

/** Endpoint of one puzzle's detail query. */
export const getHuntPuzzleEndpoint = (puzzleID: string): string => `/hunts/puzzles/${puzzleID}`;

/**
 * Consumer hunt detail. Call-ins can change solved-puzzle answers on this payload.
 */
export const getHuntCacheKeys = ({huntID}: {huntID?: string}): QueryKey[] => {
  if (!huntID) {
    return [];
  }
  return [[getHuntEndpoint(huntID)]];
};

/**
 * Single puzzle detail, including the current user's call-in history.
 */
export const getHuntPuzzleCacheKeys = ({puzzleID}: {puzzleID?: string}): QueryKey[] => {
  if (!puzzleID) {
    return [];
  }
  return [[getHuntPuzzleEndpoint(puzzleID)]];
};
