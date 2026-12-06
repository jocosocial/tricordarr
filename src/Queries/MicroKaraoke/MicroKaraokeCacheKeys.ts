/** Endpoint, and so cache key prefix, of the list of completed Micro Karaoke songs. */
export const MICRO_KARAOKE_SONG_LIST_ENDPOINT = '/microkaraoke/songlist';

/** Endpoint of one Micro Karaoke song's manifest. */
export const getMicroKaraokeSongEndpoint = (songID: number): string => `/microkaraoke/song/${songID}`;
