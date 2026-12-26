import React, {useMemo} from 'react';
import {Text} from 'react-native-paper';

import {ModerationReportGroupListItem} from '#src/Components/Lists/Items/Moderation/ModerationReportGroupListItem';
import {GroupContentRow, RowGroup} from '#src/Components/Lists/RowGroup';
import {useModeration} from '#src/Context/Contexts/ModerationContext';
import type {ReportModerationData} from '#src/Structs/ControllerStructs';

interface ModerationReportsSectionProps {
  reports: ReportModerationData[];
  emptyMessage?: string;
}

/**
 * Grouped reports section. User moderate screens pass filings against that user's content.
 */
export const ModerationReportsSection = ({
  reports,
  emptyMessage = "No reports against this user's content.",
}: ModerationReportsSectionProps) => {
  const {groupsFromReports} = useModeration();
  const groups = useMemo(() => groupsFromReports(reports), [reports, groupsFromReports]);

  return (
    <RowGroup title={'Reports'}>
      {groups.length === 0 ? (
        <GroupContentRow>
          <Text>{emptyMessage}</Text>
        </GroupContentRow>
      ) : (
        groups.map(group => (
          <ModerationReportGroupListItem key={`${group.reportType}-${group.reportedID}`} group={group} />
        ))
      )}
    </RowGroup>
  );
};
