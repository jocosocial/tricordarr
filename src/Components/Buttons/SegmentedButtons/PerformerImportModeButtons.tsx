import React from 'react';

import {AppSegmentedButtons} from '#src/Components/Buttons/SegmentedButtons/AppSegmentedButtons';
import type {SegmentedButtonType} from '#src/Types';

interface PerformerImportModeButtonsProps {
  overwrite: boolean;
  setOverwrite: (overwrite: boolean) => void;
}

/**
 * Switch between previewing and applying a bulk performer import as a merge or as an overwrite.
 */
export const PerformerImportModeButtons = ({overwrite, setOverwrite}: PerformerImportModeButtonsProps) => {
  const buttons: SegmentedButtonType[] = [
    {value: 'merge', label: 'Merge', testID: 'performerImportMerge-button'},
    {value: 'overwrite', label: 'Overwrite', testID: 'performerImportOverwrite-button'},
  ];
  return (
    <AppSegmentedButtons
      buttons={buttons}
      value={overwrite ? 'overwrite' : 'merge'}
      onValueChange={value => setOverwrite(value === 'overwrite')}
    />
  );
};
