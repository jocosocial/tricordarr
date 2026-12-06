import type {InfiniteData} from '@tanstack/react-query';

import {
  compareKaraokeSongs,
  toKaraokeSongData,
  withKaraokeLatestFavorite,
  withKaraokeSongDetailFavorite,
  withKaraokeSongFavorite,
  withLoggedPerformance,
  withSongDetailPerformance,
} from '#src/Libraries/Karaoke/KaraokeCacheReduction';
import type {KaraokeSongResponseWithPaginator} from '#src/Queries/Karaoke/KaraokeQueries';
import type {
  KaraokePerformedSongsData,
  KaraokePerformedSongsResult,
  KaraokeSongData,
} from '#src/Structs/ControllerStructs';

const makeSong = (id: string, isFavorite = false): KaraokeSongData => ({
  songID: id,
  artist: `Artist ${id}`,
  songName: `Song ${id}`,
  isMidi: false,
  isVoiceReduced: false,
  isFavorite,
  performances: [],
});

const makePerformance = (id: string, isFavorite = false, performers = 'Someone'): KaraokePerformedSongsData => ({
  songID: id,
  artist: `Artist ${id}`,
  songName: `Song ${id}`,
  performers,
  time: '2026-01-01T00:00:00Z',
  isFavorite,
});

const makeSongs = (songs: KaraokeSongData[], total = songs.length): InfiniteData<KaraokeSongResponseWithPaginator> => ({
  pageParams: [undefined],
  pages: [{songs, totalSongs: total, start: 0, limit: 50, paginator: {total, start: 0, limit: 50}}],
});

const makeLatest = (rows: KaraokePerformedSongsData[], start = 0): InfiniteData<KaraokePerformedSongsResult> => ({
  pageParams: [undefined],
  pages: [{songs: rows, paginator: {total: rows.length, start, limit: 50}}],
});

const songIDs = (data: InfiniteData<KaraokeSongResponseWithPaginator>) =>
  data.pages.flatMap(p => p.songs.map(s => s.songID));

describe('withKaraokeSongFavorite', () => {
  it('sets the flag in place in a search list', () => {
    const result = withKaraokeSongFavorite(
      makeSongs([makeSong('a'), makeSong('b')]),
      {search: 'x'},
      makeSong('b'),
      true,
    );
    expect(result.pages[0].songs.map(s => s.isFavorite)).toEqual([false, true]);
  });

  it('removes the row from the favorites list on unfavorite and lowers both totals', () => {
    const result = withKaraokeSongFavorite(
      makeSongs([makeSong('a', true), makeSong('b', true)]),
      {favorite: true},
      makeSong('a'),
      false,
    );
    expect(songIDs(result)).toEqual(['b']);
    expect(result.pages[0].paginator.total).toBe(1);
    expect(result.pages[0].totalSongs).toBe(1);
  });

  it('inserts into the favorites list in artist order and raises both totals', () => {
    const result = withKaraokeSongFavorite(
      makeSongs([makeSong('a', true), makeSong('c', true)]),
      {favorite: true},
      makeSong('b'),
      true,
    );
    expect(songIDs(result)).toEqual(['a', 'b', 'c']);
    expect(result.pages[0].paginator.total).toBe(3);
    expect(result.pages[0].totalSongs).toBe(3);
  });

  it('inserts a song held only as a performance row', () => {
    const result = withKaraokeSongFavorite(
      makeSongs([makeSong('a', true)]),
      {favorite: true},
      makePerformance('b'),
      true,
    );
    expect(songIDs(result)).toEqual(['a', 'b']);
    expect(result.pages[0].songs[1].isFavorite).toBe(true);
  });

  it('never inserts into a search list or an ordinary list', () => {
    const data = makeSongs([makeSong('a')]);
    expect(withKaraokeSongFavorite(data, {search: 'x'}, makeSong('b'), true)).toBe(data);
    expect(withKaraokeSongFavorite(data, {favorite: true, search: 'x'}, makeSong('b'), true)).toBe(data);
  });

  it('returns the same object when the flag already matches', () => {
    const data = makeSongs([makeSong('a', true)]);
    expect(withKaraokeSongFavorite(data, {search: 'x'}, makeSong('a'), true)).toBe(data);
  });

  it('does not mutate its input', () => {
    const data = makeSongs([makeSong('a', true)]);
    withKaraokeSongFavorite(data, {favorite: true}, makeSong('a'), false);
    expect(songIDs(data)).toEqual(['a']);
    expect(data.pages[0].totalSongs).toBe(1);
  });
});

describe('toKaraokeSongData', () => {
  it('keeps a full song and sets the flag', () => {
    expect(toKaraokeSongData({...makeSong('a'), isMidi: true}, true)).toMatchObject({isMidi: true, isFavorite: true});
  });

  it('fills the fields a performance row lacks', () => {
    expect(toKaraokeSongData(makePerformance('a'), true)).toEqual({...makeSong('a', true)});
  });
});

describe('withKaraokeLatestFavorite', () => {
  it('sets the flag on every performance of the song', () => {
    const result = withKaraokeLatestFavorite(
      makeLatest([makePerformance('a'), makePerformance('b'), makePerformance('a')]),
      'a',
      true,
    );
    expect(result.pages[0].songs.map(r => r.isFavorite)).toEqual([true, false, true]);
  });

  it('returns the same object when nothing changes', () => {
    const data = makeLatest([makePerformance('a', true)]);
    expect(withKaraokeLatestFavorite(data, 'a', true)).toBe(data);
    expect(withKaraokeLatestFavorite(data, 'zzz', true)).toBe(data);
  });
});

describe('withKaraokeSongDetailFavorite', () => {
  it('sets the flag on the song and its performances', () => {
    const song = {...makeSong('a'), performances: [makePerformance('a')]};
    const result = withKaraokeSongDetailFavorite(song, 'a', true);
    expect(result?.isFavorite).toBe(true);
    expect(result?.performances[0].isFavorite).toBe(true);
  });

  it('ignores another song', () => {
    const song = makeSong('a');
    expect(withKaraokeSongDetailFavorite(song, 'b', true)).toBe(song);
  });
});

describe('withLoggedPerformance', () => {
  it('prepends to the first page and raises the total', () => {
    const result = withLoggedPerformance(makeLatest([makePerformance('a')]), {}, makePerformance('b'));
    expect(result.pages[0].songs.map(r => r.songID)).toEqual(['b', 'a']);
    expect(result.pages[0].paginator.total).toBe(2);
  });

  it('skips search lists', () => {
    const data = makeLatest([makePerformance('a')]);
    expect(withLoggedPerformance(data, {search: 'x'}, makePerformance('b'))).toBe(data);
  });

  it('skips a list that does not start at the first page', () => {
    const data = makeLatest([makePerformance('a')], 50);
    expect(withLoggedPerformance(data, {}, makePerformance('b'))).toBe(data);
  });
});

describe('withSongDetailPerformance', () => {
  it('appends to the matching song', () => {
    expect(withSongDetailPerformance(makeSong('a'), makePerformance('a'))?.performances).toHaveLength(1);
  });

  it('ignores another song', () => {
    const song = makeSong('a');
    expect(withSongDetailPerformance(song, makePerformance('b'))).toBe(song);
  });
});

describe('compareKaraokeSongs', () => {
  it('orders by artist then title', () => {
    expect(compareKaraokeSongs({...makeSong('1'), artist: 'B'}, {...makeSong('2'), artist: 'A'})).toBeGreaterThan(0);
    expect(
      compareKaraokeSongs(
        {...makeSong('1'), artist: 'A', songName: 'a'},
        {...makeSong('2'), artist: 'A', songName: 'b'},
      ),
    ).toBeLessThan(0);
  });
});
