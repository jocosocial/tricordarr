import {useSession} from '#src/Context/Contexts/SessionContext';
import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {useFezCacheReducer} from '#src/Hooks/Fez/useFezCacheReducer';
import {useTokenAuthMutation} from '#src/Queries/TokenAuthMutation';
import {
  type FezPostData,
  FezPostDataSchema,
  type PostReactionData,
  type UserHeader,
} from '#src/Structs/ControllerStructs';
import type {ReactionAction} from '#src/Types/Reactions';

/** Mutation key of every chat post reaction, so a post can tell whether one of its own is in flight. */
export const FEZ_POST_REACTION_MUTATION_KEY = ['fezPostReaction'];

export interface FezPostReactionProps {
  /** The chat holding the post, whose cache is patched. */
  fezID: string;
  postID: number;
  /** A Unicode emoji or a custom emoji token such as `:arr:`, exactly as Swiftarr stores it. */
  reaction: string;
  action: ReactionAction;
}

/**
 * Add or remove the user's emoji reaction on a chat (Seamail, LFG or private event) post. Applied
 * optimistically in onMutate, inverted and invalidated in onError, and replaced by Swiftarr's
 * snapshot in onSuccess. The other members' devices hear about it over the chat socket.
 */
export const useFezPostReactionMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const {currentAccount} = useSession();
  const {updatePostReaction, setPostReactions, invalidateFez} = useFezCacheReducer();

  const reactionQueryHandler = async ({postID, reaction, action}: FezPostReactionProps) => {
    const endpoint = action === 'delete' ? 'unreact' : 'react';
    return await apiPost<FezPostData, PostReactionData>(
      `/fez/post/${postID}/${endpoint}`,
      {reaction},
      {schema: FezPostDataSchema},
    );
  };

  const user: UserHeader | undefined = currentAccount
    ? {userID: currentAccount.userID, username: currentAccount.username, userImage: currentAccount.userImage}
    : undefined;

  return useTokenAuthMutation(reactionQueryHandler, {
    mutationKey: FEZ_POST_REACTION_MUTATION_KEY,
    onMutate: ({fezID, postID, reaction, action}) => {
      if (user) {
        updatePostReaction(fezID, postID, user, reaction, action === 'create');
      }
    },
    onSuccess: (response, {fezID, postID}) => {
      setPostReactions(fezID, postID, response.data.reactions, response.data.reactionRevision);
    },
    onError: (_error, {fezID, postID, reaction, action}) => {
      if (user) {
        updatePostReaction(fezID, postID, user, reaction, action !== 'create');
      }
      void invalidateFez(fezID);
    },
  });
};
