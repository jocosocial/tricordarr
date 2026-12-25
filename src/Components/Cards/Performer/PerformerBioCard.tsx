import React from 'react';

import {GroupContentRow, RowGroup} from '#src/Components/Lists/RowGroup';
import {ContentText} from '#src/Components/Text/ContentText';

interface PerformerBioCardProps {
  bio: string;
}

/** What the performer says about themselves. */
export const PerformerBioCard = ({bio}: PerformerBioCardProps) => {
  return (
    <RowGroup title={'About'}>
      <GroupContentRow>
        <ContentText text={bio} forceMarkdown={true} />
      </GroupContentRow>
    </RowGroup>
  );
};
