import {z} from 'zod';

import {useTokenAuthQuery} from '#src/Queries/TokenAuthQuery';
import {
  MicroKaraokeCompletedSong,
  MicroKaraokeCompletedSongSchema,
  MicroKaraokeSongManifest,
  MicroKaraokeSongManifestSchema,
} from '#src/Structs/ControllerStructs';

export const useMicroKaraokeSonglistQuery = () => {
  return useTokenAuthQuery<MicroKaraokeCompletedSong[]>('/microkaraoke/songlist', {
    schema: z.array(MicroKaraokeCompletedSongSchema),
  });
};

export const useMicroKaraokeSongQuery = (songID: number, enabled = true) => {
  return useTokenAuthQuery<MicroKaraokeSongManifest>(`/microkaraoke/song/${songID}`, {
    schema: MicroKaraokeSongManifestSchema,
    enabled: enabled,
  });
};
