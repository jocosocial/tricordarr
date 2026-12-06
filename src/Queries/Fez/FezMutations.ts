import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {useFezCacheReducer} from '#src/Hooks/Fez/useFezCacheReducer';
import {getFezEndpoint} from '#src/Queries/Fez/FezCacheKeys';
import {useTokenAuthMutation} from '#src/Queries/TokenAuthMutation';
import {type FezContentData, type FezData, FezDataSchema, type UserHeader} from '#src/Structs/ControllerStructs';
import type {WithFezID} from '#src/Types';

interface FezCreateMutationProps {
  fezContentData: FezContentData;
  /**
   * Set when the chat is created as a privileged user ('TwitarrTeam', 'moderator', 'CommunitySupport'), so
   * only that user's cached lists receive it.
   */
  forUser?: string;
}

/**
 * Creates a chat (Seamail, LFG or Private Event). onSuccess inserts the returned fez into the cached lists
 * and seeds its detail cache. The response carries the opening post, so no `appendPost` follows.
 * POST /api/v3/fez/create
 */
export const useFezCreateMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const {createFez} = useFezCacheReducer();

  const fezCreateQueryHandler = async ({fezContentData}: FezCreateMutationProps) => {
    return await apiPost<FezData, FezContentData>('/fez/create', fezContentData, {schema: FezDataSchema});
  };

  return useTokenAuthMutation(fezCreateQueryHandler, {
    onSuccess: (response, {forUser}) => createFez(response.data, forUser),
  });
};

interface FezUpdateMutationProps {
  fezID: string;
  fezContentData: FezContentData;
  /** Set when a moderator edits from the moderate screen: the fez before the edit and the editor. */
  moderation?: {previousFez: FezData; editor: UserHeader};
}

/**
 * Edits a chat. onSuccess replaces the fez in the cached lists and detail and, for a moderator edit,
 * patches the fez moderation cache.
 * POST /api/v3/fez/:id/update
 */
export const useFezUpdateMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const {updateFez, updateFezModeration} = useFezCacheReducer();

  const fezUpdateQueryHandler = async ({fezID, fezContentData}: FezUpdateMutationProps) => {
    return await apiPost<FezData, FezContentData>(`/fez/${fezID}/update`, fezContentData, {schema: FezDataSchema});
  };

  return useTokenAuthMutation(fezUpdateQueryHandler, {
    onSuccess: (response, {fezID, moderation}) => {
      updateFez(fezID, response.data);
      if (moderation) {
        updateFezModeration(fezID, moderation.previousFez, response.data, moderation.editor);
      }
    },
  });
};

/**
 * Marks all posts in a chat as read without fetching them.
 * POST /api/v3/fez/:fez_ID/markRead
 *
 * One-way action with no inverse: the hook applies `markRead` to the cache in onMutate and has no
 * rollback, because the prior read counts are not captured. A failed request self-heals on the next
 * refetch of the chat.
 */
export const useFezMarkReadMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const {markRead} = useFezCacheReducer();

  const fezMarkReadQueryHandler = async ({fezID}: WithFezID) => {
    return await apiPost(`/fez/${fezID}/markRead`);
  };

  return useTokenAuthMutation(fezMarkReadQueryHandler, {
    onMutate: ({fezID}) => {
      markRead(fezID);
    },
  });
};

/**
 * Cancels an LFG or private event. onSuccess replaces the fez in the caches with the returned, cancelled one.
 * POST /api/v3/fez/:id/cancel
 */
export const useFezCancelMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const {cancelFez} = useFezCacheReducer();

  const cancelQueryHandler = async ({fezID}: WithFezID) => {
    return await apiPost<FezData>(`/fez/${fezID}/cancel`, undefined, {schema: FezDataSchema});
  };

  return useTokenAuthMutation(cancelQueryHandler, {
    onSuccess: (response, {fezID}) => cancelFez(fezID, response.data),
  });
};

/**
 * Deletes a fez. Shared by the owner's delete alert and the moderate screen; onSuccess removes it from the
 * cached lists and drops its detail cache for both. The delete is confirmed by the server, so there is no
 * optimistic write and no rollback.
 * DELETE /api/v3/fez/:id
 */
export const useFezDeleteMutation = () => {
  const {apiDelete} = useSwiftarrQueryClient();
  const {deleteFez} = useFezCacheReducer();

  const deleteQueryHandler = async ({fezID}: WithFezID) => {
    return await apiDelete(getFezEndpoint(fezID));
  };

  return useTokenAuthMutation(deleteQueryHandler, {
    onSuccess: (_data, {fezID}) => deleteFez(fezID),
  });
};
