import React from 'react';
import {Card} from 'react-native-paper';

import {DataFieldListItem} from '#src/Components/Lists/Items/DataFieldListItem';
import {ListSection} from '#src/Components/Lists/ListSection';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {DinnerTeamHelpers} from '#src/Helpers/Enums/DinnerTeamHelpers';
import {useOpenExternalUrl} from '#src/Hooks/UI/useOpenExternalUrl';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {parseRoomNumber} from '#src/Libraries/ShipIndex';
import type {ProfilePublicData} from '#src/Structs/ControllerStructs';

interface UserProfileCardProps {
  user: ProfilePublicData;
}

export const UserProfileCard = ({user}: UserProfileCardProps) => {
  const openUrl = useOpenExternalUrl();
  const {commonStyles} = useStyles();
  const openPath = useOpenPath();
  // roomNumber can be a lettered sub-unit ("7000A"), not just digits, so this
  // can't be a plain Number() check — that silently NaNs on the letter.
  const onRoomPress = parseRoomNumber(user.roomNumber)
    ? () => openPath(AppPaths.map({room: user.roomNumber}))
    : undefined;
  return (
    <Card>
      <Card.Title titleNumberOfLines={0} title={'User Profile'} />
      <Card.Content style={[commonStyles.paddingHorizontalZero]}>
        <ListSection>
          {user.header.displayName && (
            <DataFieldListItem title={'Display Name'} description={user.header.displayName} />
          )}
          {user.realName && <DataFieldListItem title={'Real Name'} description={user.realName} />}
          {user.header.username && <DataFieldListItem title={'Username'} description={user.header.username} />}
          {user.header.preferredPronoun && (
            <DataFieldListItem title={'Pronouns'} description={user.header.preferredPronoun} />
          )}
          {user.dinnerTeam && (
            <DataFieldListItem title={'Dinner Team'} description={DinnerTeamHelpers.getLabel(user.dinnerTeam)} />
          )}
          {user.email && (
            <DataFieldListItem
              title={'Email'}
              description={user.email}
              onPress={() => openUrl(`mailto:${user.email}`)}
            />
          )}
          {user.homeLocation && <DataFieldListItem title={'Home Location'} description={user.homeLocation} />}
          {user.roomNumber && (
            <DataFieldListItem title={'Room Number'} description={user.roomNumber} onPress={onRoomPress} />
          )}
          {user.discordUsername && <DataFieldListItem title={'Discord Username'} description={user.discordUsername} />}
        </ListSection>
      </Card.Content>
    </Card>
  );
};
