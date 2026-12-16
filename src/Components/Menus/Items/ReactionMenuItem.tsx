import React from 'react';
import {Menu} from 'react-native-paper';

import {usePostReactions} from '#src/Context/Contexts/PostReactionContext';
import {useReactionData} from '#src/Context/Contexts/ReactionDataContext';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {AppIcons} from '#src/Enums/Icons';
import type {ReactionTarget} from '#src/Types/Reactions';

interface ReactionMenuItemProps {
  target: ReactionTarget;
  closeMenu: () => void;
}

/**
 * Opens the emoji picker for a forum or chat post. Disabled on the user's own posts, which Swiftarr
 * does not let them react to.
 */
export const ReactionMenuItem = ({target, closeMenu}: ReactionMenuItemProps) => {
  const {currentUserID} = useSession();
  const {canReact} = useReactionData();
  const {openReactionPicker} = usePostReactions();
  return (
    <Menu.Item
      testID={'postActionsReact-button'}
      dense={false}
      leadingIcon={AppIcons.react}
      title={'React'}
      disabled={!canReact(target, currentUserID)}
      onPress={() => {
        closeMenu();
        openReactionPicker(target);
      }}
    />
  );
};
