import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {useForumCacheReducer} from '#src/Hooks/Forum/useForumCacheReducer';
import {useTokenAuthMutation} from '#src/Queries/TokenAuthMutation';
import type {PostData} from '#src/Structs/ControllerStructs';

interface ForumPostBookmarkProps {
  /** The full post as the caller holds it: the reducer inserts it into the bookmarked-posts lists. */
  post: PostData;
  /** Thread the post is viewed through, so the thread caches can be patched. */
  forumID?: string;
  action: 'create' | 'delete';
}

/**
 * Bookmark or unbookmark a post. Optimistically flips the cache in onMutate and rolls back (plus
 * invalidates) in onError, so the rollback survives the calling menu item unmounting mid-request
 * (unbookmarking removes the row from the Favorite Posts list).
 */
export const useForumPostBookmarkMutation = () => {
  const {apiPost, apiDelete} = useSwiftarrQueryClient();
  const {updatePostBookmark, invalidateForum} = useForumCacheReducer();

  const bookmarkQueryHandler = async ({post, action}: ForumPostBookmarkProps) => {
    if (action === 'delete') {
      return await apiDelete(`/forum/post/${post.postID}/bookmark`);
    }
    return await apiPost(`/forum/post/${post.postID}/bookmark`);
  };
  return useTokenAuthMutation(bookmarkQueryHandler, {
    onMutate: ({post, forumID, action}) => {
      updatePostBookmark(post, forumID, action === 'create');
    },
    onError: (_error, {post, forumID, action}) => {
      updatePostBookmark(post, forumID, action !== 'create');
      void invalidateForum(forumID);
    },
  });
};
