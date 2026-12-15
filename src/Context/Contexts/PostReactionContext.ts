import {createContext, useContext} from 'react';

import type {ReactionData} from '#src/Structs/ControllerStructs';
import type {ReactionTarget} from '#src/Types/Reactions';

export interface PostReactionContextType {
  /**
   * Adds the user's `reaction` to the post, or removes it if they already hold it. Ignored when the
   * user may not react to the post or the post already has a reaction request in flight.
   */
  toggleReaction: (target: ReactionTarget, reaction: string) => void;
  /** Opens the emoji picker for the post. Choosing an emoji toggles it like a badge tap. */
  openReactionPicker: (target: ReactionTarget) => void;
  /** Opens the list of who reacted to a post with what. */
  openReactionDetails: (reactions: ReactionData[]) => void;
}

export const PostReactionContext = createContext<PostReactionContextType>({
  toggleReaction: () => {},
  openReactionPicker: () => {},
  openReactionDetails: () => {},
});

/**
 * Reactions on forum and chat posts: sending them, the emoji picker and the who-reacted list. See
 * PostReactionProvider for why this is one app-wide provider.
 */
export const usePostReactions = () => useContext(PostReactionContext);
