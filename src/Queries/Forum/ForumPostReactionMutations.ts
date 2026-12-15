import {useSession} from '#src/Context/Contexts/SessionContext';
import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {useForumCacheReducer} from '#src/Hooks/Forum/useForumCacheReducer';
import {useTokenAuthMutation} from '#src/Queries/TokenAuthMutation';
import {type PostData, PostDataSchema, type PostReactionData, type UserHeader} from '#src/Structs/ControllerStructs';
import type {ReactionAction} from '#src/Types/Reactions';

/** Mutation key of every forum post reaction, so a post can tell whether one of its own is in flight. */
export const FORUM_POST_REACTION_MUTATION_KEY = ['forumPostReaction'];

export interface ForumPostReactionProps {
  postID: number;
  /** Thread the post is viewed through, so the thread caches can be patched. */
  forumID?: string;
  /** A Unicode emoji or a custom emoji token such as `:arr:`, exactly as Swiftarr stores it. */
  reaction: string;
  action: ReactionAction;
}

/**
 * Add or remove the user's emoji reaction on a forum post. Optimistically applies the change in
 * onMutate and, if the request fails, applies the inverse and invalidates. On success the post's
 * reactions are replaced by the snapshot Swiftarr returns, which also carries what other users did
 * meanwhile. The cache work lives on the hook so it survives the caller unmounting mid-request.
 */
export const useForumPostReactionMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const {currentAccount} = useSession();
  const {updatePostReaction, setPostReactions, invalidateForum, invalidatePost} = useForumCacheReducer();

  const reactionQueryHandler = async ({postID, reaction, action}: ForumPostReactionProps) => {
    const endpoint = action === 'delete' ? 'unreact' : 'react';
    return await apiPost<PostData, PostReactionData>(
      `/forum/post/${postID}/${endpoint}`,
      {reaction},
      {schema: PostDataSchema},
    );
  };

  const user: UserHeader | undefined = currentAccount
    ? {userID: currentAccount.userID, username: currentAccount.username, userImage: currentAccount.userImage}
    : undefined;

  return useTokenAuthMutation(reactionQueryHandler, {
    mutationKey: FORUM_POST_REACTION_MUTATION_KEY,
    onMutate: ({postID, forumID, reaction, action}) => {
      if (user) {
        updatePostReaction(postID, forumID, user, reaction, action === 'create');
      }
    },
    onSuccess: (response, {postID, forumID}) => {
      if (user) {
        setPostReactions(postID, forumID, user.userID, response.data);
      }
    },
    onError: (_error, {postID, forumID, reaction, action}) => {
      if (user) {
        updatePostReaction(postID, forumID, user, reaction, action !== 'create');
      }
      void invalidatePost(postID);
      void invalidateForum(forumID);
    },
  });
};
