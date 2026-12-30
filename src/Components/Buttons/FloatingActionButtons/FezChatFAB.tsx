import React from 'react';

import {BaseFAB} from '#src/Components/Buttons/FloatingActionButtons/BaseFAB';
import {AppIcons} from '#src/Enums/Icons';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {unreadCount} from '#src/Libraries/UnreadCounts';
import type {FezData} from '#src/Structs/ControllerStructs';

interface FezChatFABProps {
  fez: FezData;
  /** The read count from before this screen's own fetch marked the chat read. */
  initialReadCount?: number;
}

/**
 * Opens the chat of an LFG or private event. Badged with the number of unread posts. A muted chat shows a muted icon
 * instead, and no badge.
 */
export const FezChatFAB = ({fez, initialReadCount}: FezChatFABProps) => {
  const openPath = useOpenPath();
  const isMuted = !!fez.members?.isMuted;
  const unread =
    fez.members && !isMuted ? unreadCount(fez.members.postCount, initialReadCount ?? fez.members.readCount) : 0;
  const state = isMuted ? ', muted' : unread > 0 ? `, ${unread} new` : '';

  return (
    <BaseFAB
      icon={isMuted ? AppIcons.mute : AppIcons.chat}
      label={'Chat'}
      accessibilityLabel={`Chat${state}`}
      badge={unread > 0 ? unread : undefined}
      onPress={() => openPath(AppPaths.fezChat(fez.fezID, fez.fezType, {initialReadCount}), {mode: 'popToOrPush'})}
      testID={'fezChat-fab'}
    />
  );
};
