import {
  BOARDGAME_LIST_ENDPOINT,
  BOARDGAME_RECOMMEND_ENDPOINT,
  getBoardgameEndpoint,
  getBoardgameExpansionsEndpoint,
} from '#src/Queries/Boardgames/BoardgameCacheKeys';
import {useOpenPaginationQuery, useOpenQuery} from '#src/Queries/OpenQuery';
import type {TokenAuthPaginationQueryOptionsTypeV2} from '#src/Queries/TokenAuthQuery';
import {
  type BoardgameData,
  BoardgameDataSchema,
  type BoardgameResponseData,
  BoardgameResponseDataSchema,
} from '#src/Structs/ControllerStructs';
import type {BoardgameListQuery} from '#src/Structs/QueryStructs';

interface BoardgamesQueryOptions {
  search?: string;
  favorite?: boolean;
  options?: TokenAuthPaginationQueryOptionsTypeV2<BoardgameResponseData>;
}

interface BoardgameQueryOptions {
  boardgameID: string;
  options?: TokenAuthPaginationQueryOptionsTypeV2<BoardgameResponseData>;
}

interface BoardgameRecommendQueryOptions {
  options?: TokenAuthPaginationQueryOptionsTypeV2<BoardgameResponseData>;
}

/**
 * List/search boardgames. Swiftarr GETs are flex routes (optional auth), so this uses
 * `useOpenPaginationQuery`. `isFavorite` on each result is `false` for a logged-out request.
 * `favorite` filtering requires a token; callers must hide the UI that would request it
 * while logged out (see BoardgameListScreen's Favorites toggle).
 */
export const useBoardgamesQuery = ({search, favorite, options}: BoardgamesQueryOptions) => {
  const queryParams: BoardgameListQuery = {
    ...(favorite && {favorite: favorite}),
    ...(search && {search: search}),
  };
  return useOpenPaginationQuery<BoardgameResponseData, BoardgameListQuery>(
    BOARDGAME_LIST_ENDPOINT,
    {...options, schema: BoardgameResponseDataSchema},
    queryParams,
  );
};

/**
 * Single boardgame. Flex auth.
 */
export const useBoardgameQuery = ({boardgameID}: BoardgameQueryOptions) => {
  return useOpenQuery<BoardgameData>(getBoardgameEndpoint(boardgameID), {schema: BoardgameDataSchema});
};

/**
 * Expansions for a boardgame. Flex auth.
 */
export const useBoardgameExpansionsQuery = ({boardgameID, options}: BoardgameQueryOptions) => {
  return useOpenPaginationQuery<BoardgameResponseData>(getBoardgameExpansionsEndpoint(boardgameID), {
    ...options,
    schema: BoardgameResponseDataSchema,
  });
};

/**
 * Boardgame recommendation guide. Flex auth.
 */
export const useBoardgameRecommendQuery = ({options}: BoardgameRecommendQueryOptions) => {
  return useOpenPaginationQuery<BoardgameResponseData>(BOARDGAME_RECOMMEND_ENDPOINT, {
    ...options,
    schema: BoardgameResponseDataSchema,
  });
};
