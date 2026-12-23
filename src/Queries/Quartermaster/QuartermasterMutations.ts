import {type QueryKey, useQueryClient} from '@tanstack/react-query';
import {z} from 'zod';

import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {useModerationCacheReducer} from '#src/Hooks/Moderation/useModerationCacheReducer';
import {useQuartermasterCacheReducer} from '#src/Hooks/Quartermaster/useQuartermasterCacheReducer';
import {invalidateQueryKeys} from '#src/Libraries/QueryInvalidation';
import {getQuartermasterModerationEndpoint} from '#src/Queries/Quartermaster/QuartermasterCacheKeys';
import {useTokenAuthMutation} from '#src/Queries/TokenAuthMutation';
import {
  type QuartermasterContentData,
  type QuartermasterCreateData,
  type QuartermasterData,
  QuartermasterDataSchema,
} from '#src/Structs/ControllerStructs';

/**
 * Creates one or more Quartermastarr items. Returns the created items, which onSuccess adds to the cached lists.
 * POST /api/v3/quartermaster/create
 */
export const useQuartermasterCreateMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const {createItems} = useQuartermasterCacheReducer();

  const queryHandler = async ({createData}: {createData: QuartermasterCreateData}) => {
    return await apiPost<QuartermasterData[], QuartermasterCreateData>('/quartermaster/create', createData, {
      schema: z.array(QuartermasterDataSchema),
    });
  };

  return useTokenAuthMutation(queryHandler, {
    onSuccess: response => createItems(response.data),
  });
};

/**
 * Replaces the contents of a Quartermastarr item. Returns the updated item, which onSuccess patches into
 * the caches. A moderator edits from the moderate screen, whose payload (content, edit history) is
 * server-generated and can't be patched locally (spec rule 7.1), so onSuccess also invalidates it. That
 * screen stays mounted under the edit screen; the invalidation is a no-op when nothing has loaded it.
 * POST /api/v3/quartermaster/:id/update
 */
export const useQuartermasterUpdateMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const queryClient = useQueryClient();
  const {updateItem} = useQuartermasterCacheReducer();

  const queryHandler = async ({itemID, contentData}: {itemID: string; contentData: QuartermasterContentData}) => {
    return await apiPost<QuartermasterData, QuartermasterContentData>(`/quartermaster/${itemID}/update`, contentData, {
      schema: QuartermasterDataSchema,
    });
  };

  return useTokenAuthMutation(queryHandler, {
    onSuccess: (response, {itemID}) => {
      updateItem(response.data);
      void invalidateQueryKeys(queryClient, [[getQuartermasterModerationEndpoint(itemID)]]);
    },
  });
};

/**
 * Soft-deletes a Quartermastarr item. Allowed for the owner (while the item is not
 * quarantined or locked) and for moderators. onSuccess removes the item from the caches; the server has
 * confirmed the delete, so there is no optimistic write. A moderator passes `moderationKeys` so the
 * item's `/mod/*` view, which has to refetch for isDeleted to flip, is refetched with the action log.
 * POST /api/v3/quartermaster/:id/delete
 */
export const useQuartermasterDeleteMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const {deleteItem} = useQuartermasterCacheReducer();
  const {invalidateModerationViews} = useModerationCacheReducer();

  const queryHandler = async ({itemID}: {itemID: string; moderationKeys?: QueryKey[]}) => {
    return await apiPost(`/quartermaster/${itemID}/delete`);
  };

  return useTokenAuthMutation(queryHandler, {
    onSuccess: async (_data, {itemID, moderationKeys}) => {
      deleteItem(itemID);
      if (moderationKeys) {
        await invalidateModerationViews(moderationKeys);
      }
    },
  });
};
