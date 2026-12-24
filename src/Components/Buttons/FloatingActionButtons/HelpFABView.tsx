import React from 'react';
import type {IconSource} from 'react-native-paper/lib/typescript/components/Icon';

import {HelpFAB} from '#src/Components/Buttons/FloatingActionButtons/HelpFAB';
import {GroupContentRow} from '#src/Components/Lists/RowGroup';

interface HelpFABViewProps {
  icon: IconSource;
  label?: string;
}

/** A picture of a screen's floating action button, as a row of a help chapter. */
export const HelpFABView = ({icon, label}: HelpFABViewProps) => {
  return (
    <GroupContentRow>
      <HelpFAB icon={icon} label={label} />
    </GroupContentRow>
  );
};
