import React from 'react';

import {BaseFAB} from '#src/Components/Buttons/FloatingActionButtons/BaseFAB';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';

interface CommunitySupportFABProps {
  showLabel?: boolean;
}

/**
 * Starts a new Community Support report.
 */
export const CommunitySupportFAB = ({showLabel}: CommunitySupportFABProps) => {
  const openPath = useOpenPath();
  return (
    <BaseFAB
      onPress={() => openPath(AppPaths.communitySupportReportCreate())}
      label={'New Report'}
      showLabel={showLabel}
      testID={'communitySupportCreate-fab'}
    />
  );
};
