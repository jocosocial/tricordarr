import React from 'react';

import {BaseFAB} from '#src/Components/Buttons/FloatingActionButtons/BaseFAB';
import {CommonStackComponents, useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';

interface CommunitySupportFABProps {
  showLabel?: boolean;
}

/**
 * Starts a new Community Support report.
 */
export const CommunitySupportFAB = ({showLabel}: CommunitySupportFABProps) => {
  const navigation = useCommonStack();
  return (
    <BaseFAB
      onPress={() => navigation.push(CommonStackComponents.communitySupportReportCreateScreen)}
      label={'New Report'}
      showLabel={showLabel}
      testID={'communitySupportCreate-fab'}
    />
  );
};
