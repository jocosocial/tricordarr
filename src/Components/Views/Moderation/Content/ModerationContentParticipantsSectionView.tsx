import React from 'react';
import {Text} from 'react-native-paper';

import {FezParticipantListItem} from '#src/Components/Lists/Items/Fez/FezParticipantListItem';
import {GroupContentRow, RowGroup} from '#src/Components/Lists/RowGroup';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {getModerateResourcePath} from '#src/Libraries/ModerationNavigation';
import type {UserHeader} from '#src/Structs/ControllerStructs';

interface ModerationContentParticipantsSectionViewProps {
  participants: UserHeader[];
  owner: UserHeader;
  isDeleted?: boolean;
  /** Blocks removing anyone while a removal is in flight. */
  isRemoving?: boolean;
  /** Whose removal is in flight. */
  removingUserID?: string;
  onRemove: (user: UserHeader) => void;
}

/**
 * Participants section on a content moderate screen. Each row opens the profile;
 * swiping it moderates the user, or removes them when allowed.
 */
export const ModerationContentParticipantsSectionView = ({
  participants,
  owner,
  isDeleted = false,
  isRemoving = false,
  removingUserID,
  onRemove,
}: ModerationContentParticipantsSectionViewProps) => {
  const openPath = useOpenPath();

  return (
    <RowGroup title={'Participants'}>
      {participants.length === 0 ? (
        <GroupContentRow>
          <Text>No participants.</Text>
        </GroupContentRow>
      ) : (
        participants.map(participant => (
          <FezParticipantListItem
            key={participant.userID}
            user={participant}
            owner={owner}
            allowRemove={true}
            onRemove={isDeleted ? undefined : () => onRemove(participant)}
            busy={isRemoving}
            isRemoving={isRemoving && removingUserID === participant.userID}
            onPress={() => openPath(AppPaths.userProfile(participant.userID))}
            onModerate={() => openPath(getModerateResourcePath('user', participant.userID))}
          />
        ))
      )}
    </RowGroup>
  );
};
