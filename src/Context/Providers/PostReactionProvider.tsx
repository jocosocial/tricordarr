import {useQueryClient} from '@tanstack/react-query';
import React, {type PropsWithChildren, useCallback, useMemo, useState} from 'react';

import {EmojiPickerSheet} from '#src/Components/Sheets/EmojiPickerSheet';
import {ReactionDetailsSheet} from '#src/Components/Sheets/ReactionDetailsSheet';
import {PostReactionContext, type PostReactionContextType} from '#src/Context/Contexts/PostReactionContext';
import {useReactionData} from '#src/Context/Contexts/ReactionDataContext';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {
  FEZ_POST_REACTION_MUTATION_KEY,
  type FezPostReactionProps,
  useFezPostReactionMutation,
} from '#src/Queries/Fez/FezPostReactionMutations';
import {
  FORUM_POST_REACTION_MUTATION_KEY,
  type ForumPostReactionProps,
  useForumPostReactionMutation,
} from '#src/Queries/Forum/ForumPostReactionMutations';
import type {ReactionData} from '#src/Structs/ControllerStructs';
import type {ReactionTarget} from '#src/Types/Reactions';

/**
 * Sends reactions for every forum and chat post, and owns the one emoji picker and the one
 * who-reacted sheet. Must render inside BottomSheetModalProvider (see BottomSheetProvider).
 *
 * One provider rather than a hook per post: a thread shows hundreds of posts, and each would
 * otherwise hold two mutations, two cache reducers and two sheets. Rows only read this context. The
 * sheets live here for the same reason ShareSheetProvider owns the share sheet: the actions menu that
 * opens the picker unmounts its children when it closes.
 *
 * Each change is applied to the cache before the request is sent (see the mutation hooks), so a tap
 * shows its result at once. A post with a request in flight ignores further taps, which would
 * otherwise send a second request computed from a state the server has not confirmed yet.
 */
export const PostReactionProvider = ({children}: PropsWithChildren) => {
  const queryClient = useQueryClient();
  const {currentUserID} = useSession();
  const {canReact, getToggleAction} = useReactionData();
  const {mutate: mutateForumPost} = useForumPostReactionMutation();
  const {mutate: mutateFezPost} = useFezPostReactionMutation();
  const [pickerTarget, setPickerTarget] = useState<ReactionTarget>();
  const [isPickerPresented, setIsPickerPresented] = useState(false);
  const [detailReactions, setDetailReactions] = useState<ReactionData[]>([]);
  const [isDetailsPresented, setIsDetailsPresented] = useState(false);

  const toggleReaction = useCallback(
    (target: ReactionTarget, reaction: string) => {
      if (!currentUserID || !canReact(target, currentUserID)) {
        return;
      }
      const postID = target.post.postID;
      const inFlight = queryClient.isMutating({
        mutationKey: target.kind === 'forumPost' ? FORUM_POST_REACTION_MUTATION_KEY : FEZ_POST_REACTION_MUTATION_KEY,
        predicate: mutation => (mutation.state.variables as {postID?: number} | undefined)?.postID === postID,
      });
      if (inFlight > 0) {
        return;
      }
      const action = getToggleAction(target.post.reactions, currentUserID, reaction);
      if (target.kind === 'forumPost') {
        mutateForumPost({postID, forumID: target.forumID, reaction, action} satisfies ForumPostReactionProps);
      } else if (target.fez) {
        mutateFezPost({fezID: target.fez.fezID, postID, reaction, action} satisfies FezPostReactionProps);
      }
    },
    [canReact, currentUserID, getToggleAction, mutateFezPost, mutateForumPost, queryClient],
  );

  const openReactionPicker = useCallback((target: ReactionTarget) => {
    setPickerTarget(target);
    setIsPickerPresented(true);
  }, []);

  const openReactionDetails = useCallback((reactions: ReactionData[]) => {
    setDetailReactions(reactions);
    setIsDetailsPresented(true);
  }, []);

  const closePicker = useCallback(() => setIsPickerPresented(false), []);
  const closeDetails = useCallback(() => setIsDetailsPresented(false), []);

  const onPickerSelect = useCallback(
    (reaction: string) => {
      if (pickerTarget) {
        toggleReaction(pickerTarget, reaction);
      }
    },
    [pickerTarget, toggleReaction],
  );

  // The picker marks the emoji the user already holds on the post, since choosing one removes it.
  const heldReactions = useMemo(
    () =>
      new Set(
        pickerTarget?.post.reactions
          .filter(group => group.users.some(user => user.userID === currentUserID))
          .map(group => group.reaction),
      ),
    [currentUserID, pickerTarget],
  );

  const value = useMemo<PostReactionContextType>(
    () => ({toggleReaction, openReactionPicker, openReactionDetails}),
    [openReactionDetails, openReactionPicker, toggleReaction],
  );

  return (
    <PostReactionContext.Provider value={value}>
      {children}
      <EmojiPickerSheet
        isPresented={isPickerPresented}
        onDismiss={closePicker}
        onSelect={onPickerSelect}
        heldReactions={heldReactions}
      />
      <ReactionDetailsSheet reactions={detailReactions} isPresented={isDetailsPresented} onDismiss={closeDetails} />
    </PostReactionContext.Provider>
  );
};
