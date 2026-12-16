import React from 'react';

import {BaseFAB} from '#src/Components/Buttons/FloatingActionButtons/BaseFAB';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';

interface DailyReportFABProps {
  showLabel?: boolean;
}

/**
 * Drafts a new daily report.
 */
export const DailyReportFAB = ({showLabel}: DailyReportFABProps) => {
  const openPath = useOpenPath();
  return (
    <BaseFAB
      onPress={() => openPath(AppPaths.adminDailyReportCreate())}
      label={'New Report'}
      showLabel={showLabel}
      testID={'dailyReportCreate-fab'}
    />
  );
};
