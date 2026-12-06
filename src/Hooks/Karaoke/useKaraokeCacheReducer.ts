import {type InfiniteData, useQueryClient} from '@tanstack/react-query';
import {useCallback} from 'react';

import {cancelQueriesWithData} from '#src/Libraries/CacheReduction';
import {
  type KaraokeLatestParams,
  type KaraokeSongsParams,
  withKaraokeLatestFavorite,
  withKaraokeSongDetailFavorite,
  withKaraokeSongFavorite,
  withLoggedPerformance,
  withSongDetailPerformance,
} from '#src/Libraries/Karaoke/KaraokeCacheReduction';
import {
  getKaraokeCacheKeys,
  getKaraokeSongEndpoint,
  KARAOKE_LATEST_ENDPOINT,
  KARAOKE_SONGS_ENDPOINT,
} from '#src/Queries/Karaoke/KaraokeCacheKeys';
import type {KaraokeSongResponseWithPaginator} from '#src/Queries/Karaoke/KaraokeQueries';
import type {
  KaraokePerformedSongsData,
  KaraokePerformedSongsResult,
  KaraokeSongData,
} from '#src/Structs/ControllerStructs';

/**
 * Hook that exposes discrete actions for updating React Query caches after karaoke mutations.
 * No local state -- just named functions that transform the cache. The karaoke mutation hooks call
 * these; components do not.
 *
 * Each cached list is judged on its own `queryKey[1]` params; see `KaraokeCacheReduction`.
 */
export const useKaraokeCacheReducer = () => {
  const queryClient = useQueryClient();

  /**
   * Set the viewer's favorite state of a song on every cache that holds it: the song lists (the
   * favorites list gains or loses the row), the recent performances and the detail. Used
   * optimistically, so it cancels refetches that would overwrite it.
   *
   * @param song The song as the caller holds it: a row of a song list, or of the recent performances.
   */
  const updateFavorite = useCallback(
    (song: KaraokeSongData | KaraokePerformedSongsData, isFavorite: boolean) => {
      cancelQueriesWithData(queryClient, [KARAOKE_SONGS_ENDPOINT]);
      cancelQueriesWithData(queryClient, [KARAOKE_LATEST_ENDPOINT]);
      cancelQueriesWithData(queryClient, [getKaraokeSongEndpoint(song.songID)]);

      for (const query of queryClient.getQueryCache().findAll({queryKey: [KARAOKE_SONGS_ENDPOINT]})) {
        const params = query.queryKey[1] as KaraokeSongsParams | undefined;
        queryClient.setQueryData<InfiniteData<KaraokeSongResponseWithPaginator>>(query.queryKey, oldData =>
          oldData ? withKaraokeSongFavorite(oldData, params, song, isFavorite) : oldData,
        );
      }
      queryClient.setQueriesData<InfiniteData<KaraokePerformedSongsResult>>(
        {queryKey: [KARAOKE_LATEST_ENDPOINT]},
        oldData => (oldData ? withKaraokeLatestFavorite(oldData, song.songID, isFavorite) : oldData),
      );
      queryClient.setQueriesData<KaraokeSongData>({queryKey: [getKaraokeSongEndpoint(song.songID)]}, oldData =>
        withKaraokeSongDetailFavorite(oldData, song.songID, isFavorite),
      );
    },
    [queryClient],
  );

  /**
   * Whether the viewer has favorited a song, as the song's detail cache or any cached list says.
   * Swiftarr's log response carries nothing, so the performance row needs this from the cache.
   * Falls back to `false`, which a refetch corrects.
   */
  const findIsFavorite = useCallback(
    (songID: string): boolean => {
      const detail = queryClient.getQueriesData<KaraokeSongData>({queryKey: [getKaraokeSongEndpoint(songID)]})[0]?.[1];
      if (detail) {
        return detail.isFavorite;
      }
      for (const [, data] of queryClient.getQueriesData<InfiniteData<KaraokePerformedSongsResult>>({
        queryKey: [KARAOKE_LATEST_ENDPOINT],
      })) {
        const row = data?.pages.flatMap(page => page.songs).find(item => item.songID === songID);
        if (row) {
          return row.isFavorite;
        }
      }
      for (const [, data] of queryClient.getQueriesData<InfiniteData<KaraokeSongResponseWithPaginator>>({
        queryKey: [KARAOKE_SONGS_ENDPOINT],
      })) {
        const row = data?.pages.flatMap(page => page.songs).find(item => item.songID === songID);
        if (row) {
          return row.isFavorite;
        }
      }
      return false;
    },
    [queryClient],
  );

  /**
   * Record a logged performance: the top of the recent performances (search lists excepted) and the
   * song's detail. The time is the device's, since Swiftarr answers with no body; the next refetch
   * replaces it with the server's.
   */
  const logPerformance = useCallback(
    (song: {songID: string; artist: string; songName: string}, performers: string) => {
      const performance: KaraokePerformedSongsData = {
        songID: song.songID,
        artist: song.artist,
        songName: song.songName,
        performers,
        time: new Date().toISOString(),
        isFavorite: findIsFavorite(song.songID),
      };
      cancelQueriesWithData(queryClient, [KARAOKE_LATEST_ENDPOINT]);
      cancelQueriesWithData(queryClient, [getKaraokeSongEndpoint(song.songID)]);
      for (const query of queryClient.getQueryCache().findAll({queryKey: [KARAOKE_LATEST_ENDPOINT]})) {
        const params = query.queryKey[1] as KaraokeLatestParams | undefined;
        queryClient.setQueryData<InfiniteData<KaraokePerformedSongsResult>>(query.queryKey, oldData =>
          oldData ? withLoggedPerformance(oldData, params, performance) : oldData,
        );
      }
      queryClient.setQueriesData<KaraokeSongData>({queryKey: [getKaraokeSongEndpoint(song.songID)]}, oldData =>
        withSongDetailPerformance(oldData, performance),
      );
    },
    [queryClient, findIsFavorite],
  );

  /**
   * Invalidate a song's caches and the lists. Rollback and desync only: call it after undoing an
   * optimistic write, never on a success path.
   */
  const invalidateKaraoke = useCallback(
    (songID?: string) =>
      Promise.all(getKaraokeCacheKeys({songID}).map(queryKey => queryClient.invalidateQueries({queryKey}))),
    [queryClient],
  );

  return {updateFavorite, logPerformance, invalidateKaraoke};
};
