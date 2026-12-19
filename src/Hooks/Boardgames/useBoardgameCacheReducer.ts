import {type InfiniteData, useQueryClient} from '@tanstack/react-query';
import {useCallback} from 'react';

import {
  type BoardgameListParams,
  withBoardgameDetailFavorite,
  withBoardgameFavorite,
} from '#src/Libraries/Boardgames/BoardgameCacheReduction';
import {cancelQueriesWithData} from '#src/Libraries/CacheReduction';
import {
  BOARDGAME_EXPANSIONS_ENDPOINT_PREFIX,
  BOARDGAME_LIST_ENDPOINT,
  BOARDGAME_RECOMMEND_ENDPOINT,
  getBoardgameCacheKeys,
  getBoardgameEndpoint,
} from '#src/Queries/Boardgames/BoardgameCacheKeys';
import type {BoardgameData, BoardgameResponseData} from '#src/Structs/ControllerStructs';

/**
 * Hook that exposes discrete actions for updating React Query caches after boardgame mutations.
 * No local state -- just named functions that transform the cache. The boardgame mutation hooks call
 * these; components do not.
 *
 * Each cached list is judged on its own `queryKey[1]` params; see `BoardgameCacheReduction`.
 */
export const useBoardgameCacheReducer = () => {
  const queryClient = useQueryClient();

  /**
   * Set the viewer's favorite state of a game on every cache that holds it: the list (a `favorite`
   * list gains or loses the row), the detail, the expansions lists and the recommendations. Used
   * optimistically, so it cancels refetches that would overwrite it.
   */
  const updateFavorite = useCallback(
    (game: BoardgameData, isFavorite: boolean) => {
      cancelQueriesWithData(queryClient, [BOARDGAME_LIST_ENDPOINT]);
      cancelQueriesWithData(queryClient, [BOARDGAME_RECOMMEND_ENDPOINT]);
      cancelQueriesWithData(queryClient, [getBoardgameEndpoint(game.gameID)]);

      for (const query of queryClient.getQueryCache().findAll({queryKey: [BOARDGAME_LIST_ENDPOINT]})) {
        const params = query.queryKey[1] as BoardgameListParams | undefined;
        queryClient.setQueryData<InfiniteData<BoardgameResponseData>>(query.queryKey, oldData =>
          oldData ? withBoardgameFavorite(oldData, params, game, isFavorite) : oldData,
        );
      }
      queryClient.setQueriesData<InfiniteData<BoardgameResponseData>>(
        {queryKey: [BOARDGAME_RECOMMEND_ENDPOINT]},
        oldData => (oldData ? withBoardgameFavorite(oldData, undefined, game, isFavorite) : oldData),
      );
      // An expansions list is keyed by whichever game opened it, which is not necessarily this one, so
      // every one is judged by its contents.
      const expansionQueries = queryClient.getQueryCache().findAll({
        predicate: query =>
          typeof query.queryKey[0] === 'string' && query.queryKey[0].startsWith(BOARDGAME_EXPANSIONS_ENDPOINT_PREFIX),
      });
      for (const query of expansionQueries) {
        cancelQueriesWithData(queryClient, query.queryKey);
        queryClient.setQueryData<InfiniteData<BoardgameResponseData>>(query.queryKey, oldData =>
          oldData ? withBoardgameFavorite(oldData, undefined, game, isFavorite) : oldData,
        );
      }
      queryClient.setQueriesData<BoardgameData>({queryKey: [getBoardgameEndpoint(game.gameID)]}, oldData =>
        withBoardgameDetailFavorite(oldData, game.gameID, isFavorite),
      );
    },
    [queryClient],
  );

  /**
   * Invalidate a game's caches and the lists. Rollback and desync only: call it after undoing an
   * optimistic write, never on a success path.
   */
  const invalidateBoardgame = useCallback(
    (boardgameID?: string) =>
      Promise.all(getBoardgameCacheKeys({boardgameID}).map(queryKey => queryClient.invalidateQueries({queryKey}))),
    [queryClient],
  );

  return {updateFavorite, invalidateBoardgame};
};
