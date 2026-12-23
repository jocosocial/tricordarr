import type {QueryKey} from '@tanstack/react-query';

import {useSession} from '#src/Context/Contexts/SessionContext';
import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {useFezCacheReducer} from '#src/Hooks/Fez/useFezCacheReducer';
import {useModerationCacheReducer} from '#src/Hooks/Moderation/useModerationCacheReducer';
import {useIdempotencyKey} from '#src/Hooks/Util/useIdempotencyKey';
import {getPostContentFingerprint} from '#src/Libraries/Network/IdempotencyKey';
import {isHttpConflictError} from '#src/Libraries/Network/Retry';
import {ComposerDraftIDs, ComposerDraftStorage} from '#src/Libraries/Storage/ComposerDraftStorage';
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
 * no rollback; onSuccess appends the returned post, which is idempotent against the socket echo, and drops the
 * chat's composer draft (here rather than in the screen, so it happens even if the user has left meanwhile).
 * The request carries an idempotency key that stays the same while the same content is re-sent, so a re-send after
 * a lost response returns the existing post rather than creating a second one. The key is cleared on success and
 * on a 409 (key already spent); any other failure keeps it.
 * POST /api/v3/fez/:id/post
 */
export const useFezPostMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const {appendPost, markRead} = useFezCacheReducer();
  const {currentSession} = useSession();
  const sessionID = currentSession?.sessionID;
  const {keyFor, clear} = useIdempotencyKey();

  const queryHandler = async ({fezID, postContentData}: FezPostMutationProps) => {
    const idempotencyKey = keyFor(getPostContentFingerprint(fezID, postContentData));
    return await apiPost<FezPostData, PostContentData>(
      `/fez/${fezID}/post`,
      {...postContentData, idempotencyKey},
      {schema: FezPostDataSchema},
    );
  };

  return useTokenAuthMutation(queryHandler, {
    onMutate: ({fezID, isMember}) => {
      if (isMember) {
        markRead(fezID);
      }
    },
    onSuccess: (response, {fezID}) => {
      clear();
      appendPost(fezID, response.data);
      if (sessionID) {
        void ComposerDraftStorage.remove(sessionID, ComposerDraftIDs.fez(fezID));
      }
    },
    onError: error => {
      if (isHttpConflictError(error)) {
        clear();
      }
    },
  });
};

/**
 * Deletes a fez post, then removes it from the cached chat and lowers the counts. Moderators can delete
 * posts they did not author; the moderate screen is the only caller. `fezID` is the chat that holds it,
 * which the server does not return. `moderationKeys` are the `/mod/*` views, refetched with the action log.
 * POST /api/v3/fez/post/:id/delete
 */
export const useFezPostDeleteMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const {removePost} = useFezCacheReducer();
  const {invalidateModerationViews} = useModerationCacheReducer();

  const queryHandler = async ({postID}: {postID: string; fezID: string; moderationKeys: QueryKey[]}) => {
    return await apiPost(`/fez/post/${postID}/delete`);
  };

  return useTokenAuthMutation(queryHandler, {
    onSuccess: async (_data, {postID, fezID, moderationKeys}) => {
      removePost(fezID, Number(postID));
      await invalidateModerationViews(moderationKeys);
    },
  });
};
