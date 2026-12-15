import {createContext, useContext} from 'react';

import type {ReactionData} from '#src/Structs/ControllerStructs';
import type {ReactionAction, ReactionTarget} from '#src/Types/Reactions';

export interface ReactionDataContextType {
  /** Whether a user holds `reaction` on a post, or any reaction when it is omitted. */
  hasUserReacted: (reactions: ReactionData[], userID: string, reaction?: string) => boolean;
  /** What choosing `reaction` does for a user: remove it if they hold it, otherwise add it. */
  getToggleAction: (reactions: ReactionData[], userID: string, reaction: string) => ReactionAction;
  /**
   * Whether a user may react to a post. Swiftarr refuses reactions on your own posts, and a chat
   * post shown without its chat has no cache to update.
   */
  canReact: (target: ReactionTarget, userID: string | null | undefined) => boolean;
}

export const ReactionDataContext = createContext(<ReactionDataContextType>{});

/**
 * Pure helpers for ReactionData and reaction targets. Provided as a context (rather than a plain
 * hook) so consumers get stable function references across renders - see AppImageContext.ts for the
 * full rationale.
 */
export const useReactionData = () => useContext(ReactionDataContext);
