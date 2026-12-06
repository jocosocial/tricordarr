import {type InfiniteData, useQueryClient} from '@tanstack/react-query';
import {useCallback} from 'react';

import {useSession} from '#src/Context/Contexts/SessionContext';
import type {ContentModerationStatus} from '#src/Enums/ContentModerationStatus';
import {cancelQueriesWithData} from '#src/Libraries/CacheReduction';
import {isQuartermasterItemOwner} from '#src/Libraries/Quartermaster/QuartermasterAccess';
import {
  applyCreatedItems,
  applyDeletedItem,
  applyItemVisibility,
  applyUpdatedItem,
  type QuartermasterListParams,
  withItemVisibility,
} from '#src/Libraries/Quartermaster/QuartermasterCacheReduction';
import {getQuartermasterItemEndpoint, QUARTERMASTER_LIST_KEY} from '#src/Queries/Quartermaster/QuartermasterCacheKeys';
import type {QuartermasterData, QuartermasterListData} from '#src/Structs/ControllerStructs';

/**
 * Hook that exposes discrete actions for updating React Query caches after Quartermastarr
 * mutations. No local state -- just named functions that transform the cache.
 *
 * Each cached `/quartermaster` list is judged on its own `queryKey[1]` params (category, mine,
 * search); see `QuartermasterCacheReduction` for the per-list rules. Detail caches are patched
 * by key prefix, which tolerates the extra key elements the query wrappers append.
 */
export const useQuartermasterCacheReducer = () => {
  const queryClient = useQueryClient();
  const {currentUserID} = useSession();

  /**
   * Prepend newly created items to every list cache they belong in.
   * @param items The items returned by the create endpoint.
   */
  const createItems = useCallback(
    (items: QuartermasterData[]) => {
      cancelQueriesWithData(queryClient, [QUARTERMASTER_LIST_KEY]);
      for (const query of queryClient.getQueryCache().findAll({queryKey: [QUARTERMASTER_LIST_KEY]})) {
        const params = query.queryKey[1] as QuartermasterListParams | undefined;
        queryClient.setQueryData<InfiniteData<QuartermasterListData>>(query.queryKey, oldData =>
          oldData ? applyCreatedItems(oldData, params, items) : oldData,
        );
      }
    },
    [queryClient],
  );

  /**
   * Apply an edited item to the detail cache and every list cache.
   * @param item The item returned by the update endpoint (always includes the owner).
   */
  const updateItem = useCallback(
    (item: QuartermasterData) => {
      cancelQueriesWithData(queryClient, [QUARTERMASTER_LIST_KEY]);
      queryClient.setQueriesData<QuartermasterData>({queryKey: [getQuartermasterItemEndpoint(item.itemID)]}, oldData =>
        oldData ? item : oldData,
      );
      const isOwn = isQuartermasterItemOwner(item, currentUserID);
      for (const query of queryClient.getQueryCache().findAll({queryKey: [QUARTERMASTER_LIST_KEY]})) {
        const params = query.queryKey[1] as QuartermasterListParams | undefined;
        queryClient.setQueryData<InfiniteData<QuartermasterListData>>(query.queryKey, oldData =>
          oldData ? applyUpdatedItem(oldData, params, item, isOwn) : oldData,
        );
      }
    },
    [queryClient, currentUserID],
  );

  /**
   * Remove a deleted item from every list cache and drop its detail cache. A detail cache that a mounted
   * screen still observes is kept (its screen's unmount lets gcTime collect it): removing it makes that
   * observer refetch the deleted item and raise an error snackbar.
   * @param itemID The ID of the deleted item.
   */
  const deleteItem = useCallback(
    (itemID: string) => {
      cancelQueriesWithData(queryClient, [QUARTERMASTER_LIST_KEY]);
      queryClient.setQueriesData<InfiniteData<QuartermasterListData>>({queryKey: [QUARTERMASTER_LIST_KEY]}, oldData =>
        oldData ? applyDeletedItem(oldData, itemID) : oldData,
      );
      queryClient.removeQueries({
        queryKey: [getQuartermasterItemEndpoint(itemID)],
        predicate: query => query.getObserversCount() === 0,
      });
    },
    [queryClient],
  );

  /**
   * After Set State on an item, patch its detail cache and every list cache with the name, description,
   * location and image the public endpoints show for the new state (the quarantine placeholder vs the
   * real content). Patches in place; the owner and sort position are untouched. Does not touch
   * `/mod/quartermaster/{id}`.
   * @param real The unmasked item from the moderation payload.
   * @param status The state just set.
   */
  const updateItemVisibility = useCallback(
    (real: QuartermasterData, status: ContentModerationStatus) => {
      cancelQueriesWithData(queryClient, [QUARTERMASTER_LIST_KEY]);
      queryClient.setQueriesData<QuartermasterData>({queryKey: [getQuartermasterItemEndpoint(real.itemID)]}, oldData =>
        oldData ? withItemVisibility(oldData, real, status) : oldData,
      );
      queryClient.setQueriesData<InfiniteData<QuartermasterListData>>({queryKey: [QUARTERMASTER_LIST_KEY]}, oldData =>
        oldData ? applyItemVisibility(oldData, real, status) : oldData,
      );
    },
    [queryClient],
  );

  return {createItems, updateItem, deleteItem, updateItemVisibility};
};
