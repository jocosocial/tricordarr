import {z} from 'zod';

import {
  getMicroKaraokeSongEndpoint,
  MICRO_KARAOKE_SONG_LIST_ENDPOINT,
} from '#src/Queries/MicroKaraoke/MicroKaraokeCacheKeys';
import {useTokenAuthQuery} from '#src/Queries/TokenAuthQuery';
import {
  type MicroKaraokeCompletedSong,
  MicroKaraokeCompletedSongSchema,
  type MicroKaraokeSongManifest,
  MicroKaraokeSongManifestSchema,
} from '#src/Structs/ControllerStructs';

export const useMicroKaraokeSonglistQuery = () => {
  return useTokenAuthQuery<MicroKaraokeCompletedSong[]>(MICRO_KARAOKE_SONG_LIST_ENDPOINT, {
    schema: z.array(MicroKaraokeCompletedSongSchema),
  });
};

export const useMicroKaraokeSongQuery = (songID: number, enabled = true) => {
  return useTokenAuthQuery<MicroKaraokeSongManifest>(getMicroKaraokeSongEndpoint(songID), {
    schema: MicroKaraokeSongManifestSchema,
    enabled: enabled,
  });
};
