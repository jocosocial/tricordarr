import React from 'react';
import {Text} from 'react-native-paper';

import {GroupContentRow, RowGroup} from '#src/Components/Lists/RowGroup';
import type {ProfilePublicData} from '#src/Structs/ControllerStructs';

interface UserAboutCardProps {
  user: ProfilePublicData;
}

/** What the user wrote about themselves. */
export const UserAboutCard = ({user}: UserAboutCardProps) => {
  return (
    <RowGroup title={'About'}>
      <GroupContentRow>
        <Text selectable={true}>{user.about}</Text>
      </GroupContentRow>
    </RowGroup>
  );
};
