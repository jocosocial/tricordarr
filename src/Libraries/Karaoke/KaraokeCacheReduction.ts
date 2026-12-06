import type {InfiniteData} from '@tanstack/react-query';

import {
  adjustPaginatorTotal,
  filterItemsFromPages,
  findInPages,
  insertAtEdge,
  insertSortedWithinLoaded,
  type PageItemAccessor,
  updateItemsInPages,
} from '#src/Libraries/CacheReduction';
import type {KaraokeSongResponseWithPaginator} from '#src/Queries/Karaoke/KaraokeQueries';
import type {
  KaraokePerformedSongsData,
  KaraokePerformedSongsResult,
  KaraokeSongData,
} from '#src/Structs/ControllerStructs';

/** Accessor for the pages of a `/karaoke` song list. */
export const karaokeSongAccessor: PageItemAccessor<KaraokeSongResponseWithPaginator, KaraokeSongData> = {
  get: page => page.songs,
  set: (page, songs) => ({...page, songs}),
};

/** Accessor for the pages of the `/karaoke/latest` performance list. */
export const karaokePerformanceAccessor: PageItemAccessor<KaraokePerformedSongsResult, KaraokePerformedSongsData> = {
  get: page => page.songs,
  set: (page, songs) => ({...page, songs}),
};

/** The filter params `useKaraokeSongsQuery` puts at `queryKey[1]` of a `/karaoke` query. */
export interface KaraokeSongsParams {
  favorite?: boolean;
  search?: string;
}

/** The filter params `useKaraokeLatestQuery` puts at `queryKey[1]` of a `/karaoke/latest` query. */
export interface KaraokeLatestParams {
  search?: string;
}

/** Order of the song list, as Swiftarr sorts it: artist, then title. */
export const compareKaraokeSongs = (a: KaraokeSongData, b: KaraokeSongData): number =>
  a.artist.localeCompare(b.artist, 'en', {sensitivity: 'base'}) ||
  a.songName.localeCompare(b.songName, 'en', {sensitivity: 'base'});

/**
 * Make a full song of one the caller holds, which may be a row of the recent performances list. Such a
 * row lacks `isMidi`, `isVoiceReduced` and `performances`; no list row reads them, and the song's own
 * query supplies the real values.
 */
export const toKaraokeSongData = (
  song: KaraokeSongData | KaraokePerformedSongsData,
  isFavorite: boolean,
): KaraokeSongData => {
  if ('isMidi' in song) {
    return {...song, isFavorite};
  }
  return {
    songID: song.songID,
    artist: song.artist,
    songName: song.songName,
    isMidi: false,
    isVoiceReduced: false,
    isFavorite,
    performances: [],
  };
};

/** Make each page's `totalSongs` agree with its (just adjusted) paginator total. */
const syncTotalSongs = (
  data: InfiniteData<KaraokeSongResponseWithPaginator>,
): InfiniteData<KaraokeSongResponseWithPaginator> => ({
  ...data,
  pages: data.pages.map(page =>
    page.totalSongs === page.paginator.total ? page : {...page, totalSongs: page.paginator.total},
  ),
});

/**
 * Apply a favorite change to one cached `/karaoke` list (a search or the favorites list).
 *
 * - Present: the flag is set in place. In a `favorite` list an unfavorite removes the row instead.
 * - Absent from a `favorite` list on favorite: inserted at its sorted position, except in a search,
 *   whose membership the client cannot decide.
 * - Anywhere else a song that is not present is not added.
 *
 * Paginator totals (and `totalSongs`) follow inserts and removals.
 */
export const withKaraokeSongFavorite = (
  data: InfiniteData<KaraokeSongResponseWithPaginator>,
  params: KaraokeSongsParams | undefined,
  song: KaraokeSongData | KaraokePerformedSongsData,
  isFavorite: boolean,
): InfiniteData<KaraokeSongResponseWithPaginator> => {
  const isMatch = (existing: KaraokeSongData) => existing.songID === song.songID;
  const present = findInPages(data, karaokeSongAccessor, isMatch);
  if (present) {
    if (params?.favorite && !isFavorite) {
      return syncTotalSongs(
        adjustPaginatorTotal(
          filterItemsFromPages(data, karaokeSongAccessor, existing => !isMatch(existing)),
          -1,
        ),
      );
    }
    if (present.isFavorite === isFavorite) {
      return data;
    }
    return updateItemsInPages(data, karaokeSongAccessor, existing =>
      isMatch(existing) ? {...existing, isFavorite} : existing,
    );
  }
  if (params?.favorite && isFavorite && !params.search && data.pages.length > 0) {
    return syncTotalSongs(
      insertSortedWithinLoaded(data, karaokeSongAccessor, toKaraokeSongData(song, true), compareKaraokeSongs),
    );
  }
  return data;
};

/**
 * Set the favorite flag on every row of the recent performances list that is a performance of the
 * song. Membership in this list does not depend on favorites, so nothing is inserted or removed.
 */
export const withKaraokeLatestFavorite = (
  data: InfiniteData<KaraokePerformedSongsResult>,
  songID: string,
  isFavorite: boolean,
): InfiniteData<KaraokePerformedSongsResult> => {
  if (!findInPages(data, karaokePerformanceAccessor, row => row.songID === songID && row.isFavorite !== isFavorite)) {
    return data;
  }
  return updateItemsInPages(data, karaokePerformanceAccessor, row =>
    row.songID === songID ? {...row, isFavorite} : row,
  );
};

/**
 * Set the favorite flag on a cached song detail, and on the performances it carries. Applies only to
 * the song with `songID`, and returns the same object when nothing changes.
 */
export const withKaraokeSongDetailFavorite = (
  data: KaraokeSongData | undefined,
  songID: string,
  isFavorite: boolean,
): KaraokeSongData | undefined => {
  if (!data || data.songID !== songID || data.isFavorite === isFavorite) {
    return data;
  }
  return {
    ...data,
    isFavorite,
    performances: data.performances.map(row => (row.isFavorite === isFavorite ? row : {...row, isFavorite})),
  };
};

/**
 * Add a freshly logged performance to the top of a cached recent performances list (newest first).
 * A search list is skipped: whether a performance matches the query cannot be decided on the client.
 * Only a list that holds its first page is touched, so the row is not planted in the middle of history.
 */
export const withLoggedPerformance = (
  data: InfiniteData<KaraokePerformedSongsResult>,
  params: KaraokeLatestParams | undefined,
  performance: KaraokePerformedSongsData,
): InfiniteData<KaraokePerformedSongsResult> => {
  if (params?.search || data.pages.length === 0 || data.pages[0].paginator.start !== 0) {
    return data;
  }
  return adjustPaginatorTotal(insertAtEdge(data, karaokePerformanceAccessor, performance, 'start'), 1);
};

/** Append a freshly logged performance to a cached song detail. Applies only to the same song. */
export const withSongDetailPerformance = (
  data: KaraokeSongData | undefined,
  performance: KaraokePerformedSongsData,
): KaraokeSongData | undefined => {
  if (!data || data.songID !== performance.songID) {
    return data;
  }
  return {...data, performances: [...data.performances, performance]};
};
