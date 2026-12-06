import {useSession} from '#src/Context/Contexts/SessionContext';
import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import type {LikeType} from '#src/Enums/LikeType';
import {useForumCacheReducer} from '#src/Hooks/Forum/useForumCacheReducer';
import {useTokenAuthMutation} from '#src/Queries/TokenAuthMutation';
import {type PostData, PostDataSchema, type UserHeader} from '#src/Structs/ControllerStructs';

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

interface ForumPostReactionProps {
  postID: string;
  /** Thread the post is viewed through, so the thread caches can be patched. */
  forumID?: string;
  reaction: LikeType;
  action: 'create' | 'delete';
}

/**
 * React to a post (like, laugh or love) or remove the reaction. Optimistically applies the change in
 * onMutate and, if the request fails, sets the user's reactions back to what they held and invalidates.
 * On success the post's reactions are replaced by the snapshot Swiftarr returns. It lives on the hook
 * so the rollback survives the menu item unmounting mid-request.
 */
export const useForumPostReactionMutation = () => {
  const {apiPost, apiDelete} = useSwiftarrQueryClient();
  const {currentAccount} = useSession();
  const {
    updatePostReaction,
    getPostReactionsHeld,
    restorePostReactions,
    setPostReactions,
    invalidateForum,
    invalidatePost,
  } = useForumCacheReducer();

  const reactionQueryHandler = async ({postID, reaction, action}: ForumPostReactionProps) => {
    if (action === 'delete') {
      return await apiDelete<PostData>(`/forum/post/${postID}/${reaction}`, {schema: PostDataSchema});
    }
    return await apiPost<PostData>(`/forum/post/${postID}/${reaction}`, undefined, {schema: PostDataSchema});
  };

  const user: UserHeader | undefined = currentAccount
    ? {userID: currentAccount.userID, username: currentAccount.username, userImage: currentAccount.userImage}
    : undefined;

  return useTokenAuthMutation(reactionQueryHandler, {
    onMutate: ({postID, forumID, reaction, action}) => {
      if (!user) {
        return {held: undefined};
      }
      const held = getPostReactionsHeld(Number(postID), user.userID);
      updatePostReaction(Number(postID), forumID, user, reaction, action === 'create');
      return {held};
    },
    onSuccess: (response, {postID, forumID}) => {
      if (user) {
        setPostReactions(Number(postID), forumID, user.userID, response.data);
      }
    },
    onError: (_error, {postID, forumID}, context) => {
      if (user && context?.held) {
        restorePostReactions(Number(postID), forumID, user, context.held);
      }
      void invalidatePost(Number(postID));
      void invalidateForum(forumID);
    },
  });
};
