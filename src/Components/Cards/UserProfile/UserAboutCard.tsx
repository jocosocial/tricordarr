import React from 'react';
import {Card, Text} from 'react-native-paper';

import type {ProfilePublicData} from '#src/Structs/ControllerStructs';

interface UserAboutCardProps {
  user: ProfilePublicData;
}

export const UserAboutCard = ({user}: UserAboutCardProps) => {
  return (
    <Card>
      <Card.Title titleNumberOfLines={0} title={'About'} />
      <Card.Content>
        <Text selectable={true}>{user.about}</Text>
      </Card.Content>
    </Card>
  );
};
