import type {QueryKey} from '@tanstack/react-query';

import {
  type SwiftarrQueryClientContextType,
  useSwiftarrQueryClient,
} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {useFezCacheReducer} from '#src/Hooks/Fez/useFezCacheReducer';
import {useModerationCacheReducer} from '#src/Hooks/Moderation/useModerationCacheReducer';
import {useOutboxSessionID} from '#src/Hooks/Outbox/useOutbox';
import type {BulkActionProps} from '#src/Libraries/BulkAction';
import {OutboxStore} from '#src/Libraries/Outbox/OutboxStore';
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
  /** Set when the form was opened from an outbox item. A successful create removes that item. */
  outboxID?: string;
}

interface FezCreateMutationOptions {
  /**
   * The calling screen asks the user what to do when the server cannot be reached, so the error snackbar
   * is skipped for an unanswered request.
   */
  offlinePrompt?: boolean;
}

/**
 * The create request itself, shared by the mutation hook and the outbox sender so both send the same thing.
 * POST /api/v3/fez/create
 */
export const postFezCreate = (apiPost: SwiftarrQueryClientContextType['apiPost'], fezContentData: FezContentData) =>
  apiPost<FezData, FezContentData>('/fez/create', fezContentData, {schema: FezDataSchema});

/**
 * Creates a chat (Seamail, LFG or Private Event). onSuccess inserts the returned fez into the cached lists
 * and seeds its detail cache, and removes the outbox item the form was opened from, if any. The response
 * carries the opening post, so no `appendPost` follows.
 * POST /api/v3/fez/create
 */
export const useFezCreateMutation = ({offlinePrompt}: FezCreateMutationOptions = {}) => {
  const {apiPost} = useSwiftarrQueryClient();
  const {createFez} = useFezCacheReducer();
  const sessionID = useOutboxSessionID();

  const fezCreateQueryHandler = async ({fezContentData}: FezCreateMutationProps) => {
    return await postFezCreate(apiPost, fezContentData);
  };

  return useTokenAuthMutation(fezCreateQueryHandler, {
    meta: {offlinePrompt},
    onSuccess: (response, {forUser, outboxID}) => {
      createFez(response.data, forUser);
      if (sessionID && outboxID) {
        void OutboxStore.remove(sessionID, outboxID);
      }
    },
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

  const fezMarkReadQueryHandler = async ({fezID}: WithFezID & BulkActionProps) => {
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

interface FezDeleteProps extends WithFezID {
  /** Set by the moderate screen: its `/mod/*` views, refetched on success along with the action log. */
  moderationKeys?: QueryKey[];
}

/**
 * Deletes a fez. Shared by the owner's delete alert and the moderate screen; onSuccess removes it from the
 * cached lists and drops its detail cache for both. The delete is confirmed by the server, so there is no
 * optimistic write and no rollback. A moderator passes `moderationKeys` so the `/mod/*` views are refetched.
 * DELETE /api/v3/fez/:id
 */
export const useFezDeleteMutation = () => {
  const {apiDelete} = useSwiftarrQueryClient();
  const {deleteFez} = useFezCacheReducer();
  const {invalidateModerationViews} = useModerationCacheReducer();

  const deleteQueryHandler = async ({fezID}: FezDeleteProps) => {
    return await apiDelete(getFezEndpoint(fezID));
  };

  return useTokenAuthMutation(deleteQueryHandler, {
    onSuccess: async (_data, {fezID, moderationKeys}) => {
      deleteFez(fezID);
      if (moderationKeys) {
        await invalidateModerationViews(moderationKeys);
      }
    },
  });
};
