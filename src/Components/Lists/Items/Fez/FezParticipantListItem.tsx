import React from 'react';

import {UserListItem} from '#src/Components/Lists/Items/User/UserListItem';
import {ManagedRowSwipeable} from '#src/Components/Swipeables/ManagedRowSwipeable';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {AppIcons} from '#src/Enums/Icons';
import {getParticipantRemoval} from '#src/Libraries/FezMembership';
import type {UserHeader} from '#src/Structs/ControllerStructs';

interface FezParticipantListItemProps {
  user: UserHeader;
  owner: UserHeader;
  /** Removes this person. Leave it out where nobody can be removed. */
  onRemove?: () => void;
  /** Leaves the group. Offered in place of `onRemove` on the viewer's own row. */
  onLeave?: () => void;
  onPress?: () => void;
  onModerate?: () => void;
  /**
   * When true, skip the "current user must be the owner" check so moderators
   * can remove members they do not own. The owner still cannot be removed.
   */
  allowRemove?: boolean;
  /** Blocks removing and leaving while either is in flight for anyone in the list. */
  busy?: boolean;
  /** This person is the one being removed. */
  isRemoving?: boolean;
}

/**
 * User row for fez/LFG/private-event participant lists. Swipes to remove the person or leave the group when the
 * viewer may, and to moderate the person when `onModerate` is given.
 */
export const FezParticipantListItem = ({
  user,
  owner,
  onRemove,
  onLeave,
  onPress,
  onModerate,
  allowRemove = false,
  busy = false,
  isRemoving = false,
}: FezParticipantListItemProps) => {
  const {currentUserID} = useSession();
  const removal = getParticipantRemoval({
    userID: user.userID,
    ownerID: owner.userID,
    currentUserID,
    asModerator: allowRemove,
  });

  const getRemoveAction = () => {
    if (removal === 'leave' && onLeave) {
      return {
        text: 'Leave',
        iconName: AppIcons.leave,
        testID: 'participantLeave-button',
        onPress: onLeave,
        disabled: busy,
        pending: isRemoving,
      };
    }
    if (removal === 'remove' && onRemove) {
      return {
        text: 'Remove',
        iconName: AppIcons.delete,
        testID: 'participantRemove-button',
        onPress: onRemove,
        disabled: busy,
        pending: isRemoving,
      };
    }
    return undefined;
  };

  return (
    <ManagedRowSwipeable
      removeAction={getRemoveAction()}
      openAction={
        onModerate && {
          text: 'Moderate',
          iconName: AppIcons.moderator,
          testID: 'participantModerate-button',
          onPress: onModerate,
        }
      }>
      <UserListItem userHeader={user} onPress={onPress} />
    </ManagedRowSwipeable>
  );
};
