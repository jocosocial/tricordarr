import React from 'react';

import {BaseFAB} from '#src/Components/Buttons/FloatingActionButtons/BaseFAB';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {AppIcons} from '#src/Enums/Icons';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {isUserInFez} from '#src/Libraries/FezMembership';
import {unreadCount} from '#src/Libraries/UnreadCounts';
import type {FezData} from '#src/Structs/ControllerStructs';

interface FezChatFABProps {
  fez: FezData;
  /** The read count from before this screen's own fetch marked the chat read. */
  initialReadCount?: number;
}

/**
 * Opens the chat of an LFG or private event. Badged with the number of unread posts. A muted chat shows a muted icon
 * instead, and no badge. Someone who only has the button as a moderator, without being in the group or its waitlist,
 * gets the moderator icon and no badge, since nothing tracks what they have read.
 */
export const FezChatFAB = ({fez, initialReadCount}: FezChatFABProps) => {
  const openPath = useOpenPath();
  const {currentUserID} = useSession();
  const isMember = isUserInFez(fez, currentUserID);
  const isMuted = !!fez.members?.isMuted;
  const unread =
    isMember && fez.members && !isMuted
      ? unreadCount(fez.members.postCount, initialReadCount ?? fez.members.readCount)
      : 0;
  const state = isMuted ? ', muted' : !isMember ? ', as moderator' : unread > 0 ? `, ${unread} new` : '';
  const icon = isMuted ? AppIcons.mute : isMember ? AppIcons.chat : AppIcons.moderator;

  return (
    <BaseFAB
      icon={icon}
      label={'Chat'}
      accessibilityLabel={`Chat${state}`}
      badge={unread > 0 ? unread : undefined}
      onPress={() => openPath(AppPaths.fezChat(fez.fezID, fez.fezType, {initialReadCount}), {mode: 'popToOrPush'})}
      testID={'fezChat-fab'}
    />
  );
};
