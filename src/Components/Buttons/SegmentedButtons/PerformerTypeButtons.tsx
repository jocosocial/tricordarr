import React from 'react';

import {AppSegmentedButtons} from '#src/Components/Buttons/SegmentedButtons/AppSegmentedButtons';
import {AppIcons} from '#src/Enums/Icons';
import type {PerformerType} from '#src/Queries/Performer/PerformerQueries';
import type {SegmentedButtonType} from '#src/Types';

interface PerformerTypeButtonsProps {
  performerType: PerformerType;
  setPerformerType: (performerType: PerformerType) => void;
}

export const PerformerTypeButtons = (props: PerformerTypeButtonsProps) => {
  const buttons: SegmentedButtonType[] = [
    {value: 'official', label: 'Official', icon: AppIcons.official, testID: 'performerOfficial-button'},
    {value: 'shadow', label: 'Shadow', testID: 'performerShadow-button'},
  ];
  const onChange = (value: string) => props.setPerformerType(value as PerformerType);
  return <AppSegmentedButtons buttons={buttons} value={props.performerType} onValueChange={onChange} />;
};
