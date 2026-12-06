import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {useForumCacheReducer} from '#src/Hooks/Forum/useForumCacheReducer';
import {useTokenAuthMutation} from '#src/Queries/TokenAuthMutation';

interface ForumPostPinProps {
  postID: number;
  /** Thread the post is viewed through, so the thread and pinned-posts caches can be patched. */
  forumID?: string;
  action: 'pin' | 'unpin';
}

/**
 * Pin or unpin a post within its thread. Optimistically flips the cache in onMutate and rolls back
 * (plus invalidates) in onError, so the rollback survives the calling menu item unmounting
 * mid-request.
 */
export const useForumPostPinMutation = () => {
  const {apiPost, apiDelete} = useSwiftarrQueryClient();
  const {updatePostPin, invalidateForum} = useForumCacheReducer();

  const PinQueryHandler = async ({postID, action}: ForumPostPinProps) => {
    if (action === 'unpin') {
      return await apiDelete(`/forum/post/${postID}/pin`);
    }
    return await apiPost(`/forum/post/${postID}/pin`);
  };

  return useTokenAuthMutation(PinQueryHandler, {
    onMutate: ({postID, forumID, action}) => {
      updatePostPin(postID, forumID, action === 'pin');
    },
    onError: (_error, {postID, forumID, action}) => {
      updatePostPin(postID, forumID, action !== 'pin');
      void invalidateForum(forumID);
    },
  });
};
