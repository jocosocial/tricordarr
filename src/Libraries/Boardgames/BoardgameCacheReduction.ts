import type {InfiniteData} from '@tanstack/react-query';

import {
  adjustPaginatorTotal,
  filterItemsFromPages,
  findInPages,
  insertSortedWithinLoaded,
  type PageItemAccessor,
  updateItemsInPages,
} from '#src/Libraries/CacheReduction';
import type {BoardgameData, BoardgameResponseData} from '#src/Structs/ControllerStructs';

/** Accessor for BoardgameResponseData pages. */
export const boardgameAccessor: PageItemAccessor<BoardgameResponseData, BoardgameData> = {
  get: page => page.gameArray,
  set: (page, items) => ({...page, gameArray: items}),
};

/** The filter params `useBoardgamesQuery` puts at `queryKey[1]` of a `/boardgames` query. */
export interface BoardgameListParams {
  favorite?: boolean;
  search?: string;
}

/**
 * Order of the boardgame list. Swiftarr sorts by the BoardGameGeek name (`bggGameName`), which the
 * client does not receive, so the JoCo `gameName` stands in for it. The two usually agree; a row that
 * does not sort the same way settles on the next refetch.
 */
export const compareBoardgames = (a: BoardgameData, b: BoardgameData): number =>
  a.gameName.localeCompare(b.gameName, 'en', {sensitivity: 'base'});

/**
 * Apply a favorite change to one cached boardgame list (the list, a search, the favorites list, an
 * expansions list or the recommendations).
 *
 * - Present: the flag is set in place. In a `favorite` list an unfavorite removes the row instead.
 * - Absent from a `favorite` list on favorite: inserted at its sorted position, except in a search,
 *   whose membership the client cannot decide.
 * - Anywhere else a game that is not present is not added.
 *
 * `game` is the full game as the caller holds it. Paginator totals follow inserts and removals.
 */
export const withBoardgameFavorite = (
  data: InfiniteData<BoardgameResponseData>,
  params: BoardgameListParams | undefined,
  game: BoardgameData,
  isFavorite: boolean,
): InfiniteData<BoardgameResponseData> => {
  const isMatch = (existing: BoardgameData) => existing.gameID === game.gameID;
  const present = findInPages(data, boardgameAccessor, isMatch);
  if (present) {
    if (params?.favorite && !isFavorite) {
      return adjustPaginatorTotal(
        filterItemsFromPages(data, boardgameAccessor, existing => !isMatch(existing)),
        -1,
      );
    }
    if (present.isFavorite === isFavorite) {
      return data;
    }
    return updateItemsInPages(data, boardgameAccessor, existing =>
      isMatch(existing) ? {...existing, isFavorite} : existing,
    );
  }
  if (params?.favorite && isFavorite && !params.search && data.pages.length > 0) {
    return insertSortedWithinLoaded(data, boardgameAccessor, {...game, isFavorite}, compareBoardgames);
  }
  return data;
};

/**
 * Set the favorite flag on a cached boardgame detail. Applies only to the game with `gameID`, and
 * returns the same object when the flag already matches.
 */
export const withBoardgameDetailFavorite = (
  data: BoardgameData | undefined,
  gameID: string,
  isFavorite: boolean,
): BoardgameData | undefined => {
  if (!data || data.gameID !== gameID || data.isFavorite === isFavorite) {
    return data;
  }
  return {...data, isFavorite};
};
