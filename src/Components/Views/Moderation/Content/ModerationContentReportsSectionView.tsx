import React from 'react';
import {Text} from 'react-native-paper';

import {ModerationReportListItem} from '#src/Components/Lists/Items/Moderation/ModerationReportListItem';
import {GroupContentRow, RowGroup} from '#src/Components/Lists/RowGroup';
import type {ReportModerationData} from '#src/Structs/ControllerStructs';

interface ModerationContentReportsSectionViewProps {
  reports: ReportModerationData[];
  emptyMessage?: string;
}

/**
 * Reports section on a content moderate screen. Renders a heading and an empty message, or one row per report.
 */
export const ModerationContentReportsSectionView = ({
  reports,
  emptyMessage = 'No reports on this content.',
}: ModerationContentReportsSectionViewProps) => {
  return (
    <RowGroup title={'Reports'}>
      {reports.length === 0 ? (
        <GroupContentRow>
          <Text>{emptyMessage}</Text>
        </GroupContentRow>
      ) : (
        reports.map(report => <ModerationReportListItem key={report.id} report={report} />)
      )}
    </RowGroup>
  );
};
