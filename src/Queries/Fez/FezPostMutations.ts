import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {useFezCacheReducer} from '#src/Hooks/Fez/useFezCacheReducer';
import {useTokenAuthMutation} from '#src/Queries/TokenAuthMutation';
import {type FezPostData, FezPostDataSchema, type PostContentData} from '#src/Structs/ControllerStructs';

// https://medium.com/@deshan.m/reusable-react-query-hooks-with-typescript-simplifying-api-calls-f2583b24c82a

interface FezPostMutationProps {
  fezID: string;
  postContentData: PostContentData;
  /** True when the viewer is a member of the chat, which makes posting also mark it read in the cache. */
  isMember?: boolean;
}

/**
 * Posts in a chat. onMutate marks the chat read in the cache for a member (the server does the same), with
 * no rollback; onSuccess appends the returned post, which is idempotent against the socket echo.
 * POST /api/v3/fez/:id/post
 */
export const useFezPostMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const {appendPost, markRead} = useFezCacheReducer();

  const queryHandler = async ({fezID, postContentData}: FezPostMutationProps) => {
    return await apiPost<FezPostData, PostContentData>(`/fez/${fezID}/post`, postContentData, {
      schema: FezPostDataSchema,
    });
  };

  return useTokenAuthMutation(queryHandler, {
    onMutate: ({fezID, isMember}) => {
      if (isMember) {
        markRead(fezID);
      }
    },
    onSuccess: (response, {fezID}) => appendPost(fezID, response.data),
  });
};

/**
 * Deletes a fez post, then removes it from the cached chat and lowers the counts. Moderators can delete
 * posts they did not author; the moderate screen is the only caller. `fezID` is the chat that holds it,
 * which the server does not return.
 * POST /api/v3/fez/post/:id/delete
 */
export const useFezPostDeleteMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const {removePost} = useFezCacheReducer();

  const queryHandler = async ({postID}: {postID: string; fezID: string}) => {
    return await apiPost(`/fez/post/${postID}/delete`);
  };

  return useTokenAuthMutation(queryHandler, {
    onSuccess: (_data, {postID, fezID}) => removePost(fezID, Number(postID)),
  });
};
