import React from 'react';
import {Text} from 'react-native-paper';

import {GroupContentRow, RowGroup} from '#src/Components/Lists/RowGroup';

interface PerformerYearsCardProps {
  years: number[];
}

/** The years the performer has been on the cruise. Nothing when there are none. */
export const PerformerYearsCard = ({years}: PerformerYearsCardProps) => {
  if (years.length === 0) {
    return null;
  }

  return (
    <RowGroup title={'Years Attended'}>
      <GroupContentRow>
        <Text selectable={true}>{years.join(', ')}</Text>
      </GroupContentRow>
    </RowGroup>
  );
};
