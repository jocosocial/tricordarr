import type {QueryKey} from '@tanstack/react-query';

/** Endpoint, and so cache key prefix, of the karaoke song search and favorites lists. */
export const KARAOKE_SONGS_ENDPOINT = '/karaoke';

/** Endpoint, and so cache key prefix, of the recent performances list. */
export const KARAOKE_LATEST_ENDPOINT = '/karaoke/latest';

/** Endpoint of a single song's detail query. */
export const getKaraokeSongEndpoint = (songID: string): string => `/karaoke/${songID}`;

/**
 * React Query keys to invalidate for karaoke. Invalidation is an escape hatch for rollback, desync
 * and the admin song reload: successful mutations go through `useKaraokeCacheReducer`.
 *
 * @param songID When set, also includes that song's detail query.
 */
export const getKaraokeCacheKeys = ({songID}: {songID?: string} = {}): QueryKey[] => {
  const keys: QueryKey[] = [[KARAOKE_SONGS_ENDPOINT], [KARAOKE_LATEST_ENDPOINT]];
  if (songID) {
    keys.push([getKaraokeSongEndpoint(songID)]);
  }
  return keys;
};
