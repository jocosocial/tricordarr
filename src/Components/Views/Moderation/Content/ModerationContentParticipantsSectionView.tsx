import React from 'react';
import {View} from 'react-native';
import {Text} from 'react-native-paper';

import {FezParticipantListItem} from '#src/Components/Lists/Items/Fez/FezParticipantListItem';
import {ListSection} from '#src/Components/Lists/ListSection';
import {ListSubheader} from '#src/Components/Lists/ListSubheader';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {getModerateResourcePath} from '#src/Libraries/ModerationNavigation';
import type {UserHeader} from '#src/Structs/ControllerStructs';

interface ModerationContentParticipantsSectionViewProps {
  participants: UserHeader[];
  owner: UserHeader;
  isDeleted?: boolean;
  isRemoving?: boolean;
  onRemove: (user: UserHeader) => void;
}

/**
 * Participants section on a content moderate screen. Each row opens the profile;
 * a shield opens Moderate User; delete removes the person when allowed.
 */
export const ModerationContentParticipantsSectionView = ({
  participants,
  owner,
  isDeleted = false,
  isRemoving = false,
  onRemove,
}: ModerationContentParticipantsSectionViewProps) => {
  const openPath = useOpenPath();
  const canRemove = !isDeleted && !isRemoving;

  return (
    <View>
      <ListSection>
        <ListSubheader>Participants</ListSubheader>
      </ListSection>
      {participants.length === 0 ? (
        <PaddedContentView padTop={true}>
          <Text>No participants.</Text>
        </PaddedContentView>
      ) : (
        participants.map(participant => (
          <FezParticipantListItem
            key={participant.userID}
            user={participant}
            owner={owner}
            allowRemove={canRemove}
            onRemove={canRemove ? () => onRemove(participant) : undefined}
            onPress={() => openPath(AppPaths.userProfile(participant.userID))}
            onModerate={() => openPath(getModerateResourcePath('user', participant.userID))}
          />
        ))
      )}
    </View>
  );
};
