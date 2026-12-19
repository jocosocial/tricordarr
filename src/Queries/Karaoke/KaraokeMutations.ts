import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {useKaraokeCacheReducer} from '#src/Hooks/Karaoke/useKaraokeCacheReducer';
import {useTokenAuthMutation} from '#src/Queries/TokenAuthMutation';
import type {KaraokePerformedSongsData, KaraokeSongData, NoteCreateData} from '#src/Structs/ControllerStructs';

interface KaraokeFavoriteMutationVariables {
  /** The song being (un)favorited, as the caller holds it. The reducer needs it to insert into the favorites list. */
  song: KaraokeSongData | KaraokePerformedSongsData;
  action: 'favorite' | 'unfavorite';
}

/**
 * Favorite or unfavorite a karaoke song. Swiftarr returns no body, so the hook optimistically updates
 * the song lists, recent performances and detail in onMutate, and in onError rolls that back and
 * invalidates. It lives on the hook rather than in per-call callbacks so the rollback still runs if
 * the caller unmounts mid-request (unfavoriting from the favorites list removes the row).
 */
export const useKaraokeFavoriteMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const {updateFavorite, invalidateKaraoke} = useKaraokeCacheReducer();

  const mutationFn = async ({song, action}: KaraokeFavoriteMutationVariables) => {
    const endpoint = action === 'favorite' ? 'favorite' : 'favorite/remove';
    await apiPost(`/karaoke/${song.songID}/${endpoint}`);
  };

  return useTokenAuthMutation(mutationFn, {
    onMutate: ({song, action}) => {
      updateFavorite(song, action === 'favorite');
    },
    onError: (_error, {song, action}) => {
      updateFavorite(song, action !== 'favorite');
      void invalidateKaraoke(song.songID);
    },
  });
};

interface KaraokeLogPerformanceVariables {
  songID: string;
  /** Artist and title, which the response does not return, for the performance row written to the cache. */
  artist: string;
  songName: string;
  note: NoteCreateData;
}

/**
 * Log a performance of a song (karaoke managers). Swiftarr answers 201 with no body, so onSuccess builds
 * the performance from the variables and writes it to the recent performances and the song's detail.
 */
export const useKaraokeLogPerformanceMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const {logPerformance} = useKaraokeCacheReducer();

  const mutationFn = async ({songID, note}: KaraokeLogPerformanceVariables) => {
    await apiPost<unknown, NoteCreateData>(`/karaoke/${songID}/logperformance`, note);
  };

  return useTokenAuthMutation(mutationFn, {
    onSuccess: (_data, {songID, artist, songName, note}) => {
      logPerformance({songID, artist, songName}, note.note);
    },
  });
};
