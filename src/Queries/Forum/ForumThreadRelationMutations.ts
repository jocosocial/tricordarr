import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {useForumCacheReducer} from '#src/Hooks/Forum/useForumCacheReducer';
import {type BulkActionProps, getRollbackInvalidateOptions} from '#src/Libraries/BulkAction';
import {useTokenAuthMutation} from '#src/Queries/TokenAuthMutation';
import type {ForumListData} from '#src/Structs/ControllerStructs';

interface ForumRelationCreateProps extends BulkActionProps {
  forumID: string;
  relationType: 'favorite' | 'mute';
  action: 'create' | 'delete';
  /** Category whose cached lists should reflect the change, if the thread is viewed through one. */
  categoryID?: string;
}

/**
 * Favorite or mute a forum thread. Optimistically flips the cache in onMutate and rolls back (plus
 * invalidates) in onError at the hook level, so the rollback survives the calling row unmounting
 * (e.g. unfavoriting from a ?favorite=true list drops the row immediately).
 */
export const useForumRelationMutation = () => {
  const {apiPost, apiDelete} = useSwiftarrQueryClient();
  const {findForumListEntry, updateFavorite, updateMute, invalidateForum} = useForumCacheReducer();

  const relationQueryHandler = async ({forumID, relationType, action}: ForumRelationCreateProps) => {
    if (action === 'delete') {
      return await apiDelete(`/forum/${forumID}/${relationType}`);
    }
    return await apiPost(`/forum/${forumID}/${relationType}`);
  };

  const applyRelation = (
    forumID: string,
    categoryID: string | undefined,
    relationType: 'favorite' | 'mute',
    value: boolean,
    knownEntry?: ForumListData,
  ) => {
    if (relationType === 'favorite') {
      updateFavorite(forumID, categoryID, value, knownEntry);
    } else {
      updateMute(forumID, categoryID, value, knownEntry);
    }
  };

  return useTokenAuthMutation(relationQueryHandler, {
    onMutate: ({forumID, categoryID, relationType, action}) => {
      // Turning a relation off can take the thread out of the only cache holding it. Keep it for the rollback.
      const entry = findForumListEntry(forumID, categoryID);
      applyRelation(forumID, categoryID, relationType, action === 'create');
      return {entry};
    },
    onError: (_error, {forumID, categoryID, relationType, action, isBulk}, context) => {
      applyRelation(forumID, categoryID, relationType, action !== 'create', context?.entry);
      void invalidateForum(forumID, categoryID, getRollbackInvalidateOptions({isBulk}));
    },
  });
};
