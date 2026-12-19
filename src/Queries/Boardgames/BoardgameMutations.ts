import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {useBoardgameCacheReducer} from '#src/Hooks/Boardgames/useBoardgameCacheReducer';
import {useTokenAuthMutation} from '#src/Queries/TokenAuthMutation';
import {
  type BoardgameData,
  type BoardgameRecommendationData,
  type BoardgameResponseData,
  BoardgameResponseDataSchema,
} from '#src/Structs/ControllerStructs';

interface BoardgameFavoriteMutationProps {
  /** The game being (un)favorited. The reducer needs the whole game to insert it into the favorites list. */
  boardgame: BoardgameData;
  action: 'favorite' | 'unfavorite';
}

/**
 * Favorite or unfavorite a boardgame. Swiftarr returns no body, so the hook optimistically updates
 * the lists, detail and expansions in onMutate, and in onError rolls that back and invalidates. It
 * lives on the hook rather than in per-call callbacks so the rollback still runs if the caller
 * unmounts mid-request (unfavoriting from the favorites list removes the row).
 */
export const useBoardgameFavoriteMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const {updateFavorite, invalidateBoardgame} = useBoardgameCacheReducer();

  const queryHandler = async ({boardgame, action}: BoardgameFavoriteMutationProps) => {
    // We don't do the same [/favorite, /unfavorite] endpoints like we do for users.
    const endpoint = action === 'favorite' ? 'favorite' : 'favorite/remove';
    return await apiPost(`/boardgames/${boardgame.gameID}/${endpoint}`);
  };

  return useTokenAuthMutation(queryHandler, {
    onMutate: ({boardgame, action}) => {
      updateFavorite(boardgame, action === 'favorite');
    },
    onError: (_error, {boardgame, action}) => {
      updateFavorite(boardgame, action !== 'favorite');
      void invalidateBoardgame(boardgame.gameID);
    },
  });
};

export const useBoardgameRecommendMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();

  const queryHandler = async ({recommendationData}: {recommendationData: BoardgameRecommendationData}) => {
    return await apiPost<BoardgameResponseData, BoardgameRecommendationData>(
      '/boardgames/recommend',
      recommendationData,
      {schema: BoardgameResponseDataSchema},
    );
  };

  return useTokenAuthMutation(queryHandler);
};
