import React from 'react';

import {AppSegmentedButtons} from '#src/Components/Buttons/SegmentedButtons/AppSegmentedButtons';
import type {SegmentedButtonType} from '#src/Types';

interface ModerationReportsButtonsProps {
  showClosed: boolean;
  setShowClosed: (showClosed: boolean) => void;
}

const buttons: SegmentedButtonType[] = [
  {value: 'open', label: 'Open', testID: 'moderationReportsOpen-button'},
  {value: 'closed', label: 'Closed', testID: 'moderationReportsClosed-button'},
];

/** Switches the moderator reports list between the reports still open and those already closed. */
export const ModerationReportsButtons = ({showClosed, setShowClosed}: ModerationReportsButtonsProps) => {
  const onChange = (value: string) => setShowClosed(value === 'closed');
  return <AppSegmentedButtons buttons={buttons} value={showClosed ? 'closed' : 'open'} onValueChange={onChange} />;
};
