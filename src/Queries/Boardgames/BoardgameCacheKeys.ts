import type {QueryKey} from '@tanstack/react-query';

/** Endpoint, and so cache key prefix, of the paginated boardgame list (also its `favorite` and `search` variants). */
export const BOARDGAME_LIST_ENDPOINT = '/boardgames';

/** Endpoint, and so cache key prefix, of the boardgame recommendation guide. */
export const BOARDGAME_RECOMMEND_ENDPOINT = '/boardgames/recommend';

/** Endpoint of a single boardgame's detail query. */
export const getBoardgameEndpoint = (boardgameID: string): string => `/boardgames/${boardgameID}`;

/** Leading part of every expansions list endpoint. Which base game a list belongs to is not known to a reducer. */
export const BOARDGAME_EXPANSIONS_ENDPOINT_PREFIX = '/boardgames/expansions/';

/** Endpoint of the expansions list of a base game (or of an expansion, which lists its base game). */
export const getBoardgameExpansionsEndpoint = (boardgameID: string): string =>
  `${BOARDGAME_EXPANSIONS_ENDPOINT_PREFIX}${boardgameID}`;

/**
 * React Query keys to invalidate for boardgames. Invalidation is an escape hatch for rollback and
 * desync only: successful mutations go through `useBoardgameCacheReducer`.
 *
 * @param boardgameID When set, also includes that game's detail and expansions queries.
 */
export const getBoardgameCacheKeys = ({boardgameID}: {boardgameID?: string} = {}): QueryKey[] => {
  const keys: QueryKey[] = [[BOARDGAME_LIST_ENDPOINT], [BOARDGAME_RECOMMEND_ENDPOINT]];
  if (boardgameID) {
    keys.push([getBoardgameEndpoint(boardgameID)]);
    keys.push([getBoardgameExpansionsEndpoint(boardgameID)]);
  }
  return keys;
};
