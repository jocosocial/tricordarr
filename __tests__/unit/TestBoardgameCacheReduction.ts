import type {InfiniteData} from '@tanstack/react-query';

import {
  compareBoardgames,
  withBoardgameDetailFavorite,
  withBoardgameFavorite,
} from '#src/Libraries/Boardgames/BoardgameCacheReduction';
import type {BoardgameData, BoardgameResponseData} from '#src/Structs/ControllerStructs';

const makeGame = (id: string, isFavorite = false): BoardgameData => ({
  gameID: id,
  gameName: `Game ${id}`,
  numCopies: 1,
  gameTypes: [],
  categories: [],
  mechanics: [],
  isExpansion: false,
  hasExpansions: false,
  isFavorite,
});

const makeData = (games: BoardgameData[], total = games.length): InfiniteData<BoardgameResponseData> => ({
  pageParams: [undefined],
  pages: [{gameArray: games, paginator: {total, start: 0, limit: 50}}],
});

const ids = (data: InfiniteData<BoardgameResponseData>) => data.pages.flatMap(p => p.gameArray.map(g => g.gameID));

describe('withBoardgameFavorite', () => {
  it('sets the flag in place in an ordinary list', () => {
    const data = makeData([makeGame('a'), makeGame('b')]);
    const result = withBoardgameFavorite(data, {}, makeGame('b'), true);
    expect(result.pages[0].gameArray.map(g => g.isFavorite)).toEqual([false, true]);
    expect(result.pages[0].paginator.total).toBe(2);
  });

  it('returns the same object when the flag already matches', () => {
    const data = makeData([makeGame('a', true)]);
    expect(withBoardgameFavorite(data, {}, makeGame('a'), true)).toBe(data);
  });

  it('does not add a game to an ordinary list it is not in', () => {
    const data = makeData([makeGame('a')]);
    expect(withBoardgameFavorite(data, {}, makeGame('b'), true)).toBe(data);
  });

  it('removes the row from a favorites list on unfavorite and lowers the total', () => {
    const data = makeData([makeGame('a', true), makeGame('b', true)]);
    const result = withBoardgameFavorite(data, {favorite: true}, makeGame('a', true), false);
    expect(ids(result)).toEqual(['b']);
    expect(result.pages[0].paginator.total).toBe(1);
  });

  it('inserts into a favorites list at the sorted position and raises the total', () => {
    const data = makeData([makeGame('a', true), makeGame('c', true)]);
    const result = withBoardgameFavorite(data, {favorite: true}, makeGame('b'), true);
    expect(ids(result)).toEqual(['a', 'b', 'c']);
    expect(result.pages[0].gameArray[1].isFavorite).toBe(true);
    expect(result.pages[0].paginator.total).toBe(3);
  });

  it('never inserts into a search list', () => {
    const data = makeData([makeGame('a', true)]);
    expect(withBoardgameFavorite(data, {favorite: true, search: 'x'}, makeGame('b'), true)).toBe(data);
  });

  it('still removes from a search list of favorites', () => {
    const data = makeData([makeGame('a', true)]);
    expect(ids(withBoardgameFavorite(data, {favorite: true, search: 'x'}, makeGame('a'), false))).toEqual([]);
  });

  it('does not mutate its input', () => {
    const data = makeData([makeGame('a', true)]);
    withBoardgameFavorite(data, {favorite: true}, makeGame('a'), false);
    expect(ids(data)).toEqual(['a']);
    expect(data.pages[0].paginator.total).toBe(1);
  });
});

describe('withBoardgameDetailFavorite', () => {
  it('sets the flag on the matching game', () => {
    expect(withBoardgameDetailFavorite(makeGame('a'), 'a', true)?.isFavorite).toBe(true);
  });

  it('ignores another game and unloaded caches', () => {
    const game = makeGame('a');
    expect(withBoardgameDetailFavorite(game, 'b', true)).toBe(game);
    expect(withBoardgameDetailFavorite(undefined, 'a', true)).toBeUndefined();
  });

  it('returns the same object when the flag already matches', () => {
    const game = makeGame('a', true);
    expect(withBoardgameDetailFavorite(game, 'a', true)).toBe(game);
  });
});

describe('compareBoardgames', () => {
  it('orders by name ignoring case', () => {
    expect(
      compareBoardgames({...makeGame('1'), gameName: 'apple'}, {...makeGame('2'), gameName: 'Banana'}),
    ).toBeLessThan(0);
  });
});
