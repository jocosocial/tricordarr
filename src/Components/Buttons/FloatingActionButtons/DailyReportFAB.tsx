import React from 'react';

import {BaseFAB} from '#src/Components/Buttons/FloatingActionButtons/BaseFAB';
import {CommonStackComponents, useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';

interface DailyReportFABProps {
  showLabel?: boolean;
}

/**
 * Drafts a new daily report.
 */
export const DailyReportFAB = ({showLabel}: DailyReportFABProps) => {
  const navigation = useCommonStack();
  return (
    <BaseFAB
      onPress={() => navigation.push(CommonStackComponents.adminDailyReportCreateScreen)}
      label={'New Report'}
      showLabel={showLabel}
      testID={'dailyReportCreate-fab'}
    />
  );
};
