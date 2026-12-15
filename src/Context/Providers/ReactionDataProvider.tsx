import React, {type PropsWithChildren} from 'react';

import {ReactionDataContext, type ReactionDataContextType} from '#src/Context/Contexts/ReactionDataContext';
import type {ReactionData} from '#src/Structs/ControllerStructs';
import type {ReactionTarget} from '#src/Types/Reactions';

const hasUserReacted = (reactions: ReactionData[], userID: string, reaction?: string) =>
  reactions.some(
    item => (reaction === undefined || item.reaction === reaction) && item.users.some(user => user.userID === userID),
  );

const getToggleAction = (reactions: ReactionData[], userID: string, reaction: string) =>
  hasUserReacted(reactions, userID, reaction) ? ('delete' as const) : ('create' as const);

const canReact = (target: ReactionTarget, userID: string | null | undefined) => {
  if (!userID || userID === target.post.author.userID) {
    return false;
  }
  return target.kind === 'forumPost' || !!target.fez;
};

const reactionDataContextValue: ReactionDataContextType = {hasUserReacted, getToggleAction, canReact};

export const ReactionDataProvider = ({children}: PropsWithChildren) => {
  return <ReactionDataContext.Provider value={reactionDataContextValue}>{children}</ReactionDataContext.Provider>;
};
