import React from 'react';

import {ConnectionDisruptedWarningView} from '#src/Components/Views/Warnings/ConnectionDisruptedWarningView';
import {MinAccessLevelWarningView} from '#src/Components/Views/Warnings/MinAccessLevelWarningView';
import {PreRegistrationWarningView} from '#src/Components/Views/Warnings/PreRegistrationWarningView';
import {usePreRegistration} from '#src/Context/Contexts/PreRegistrationContext';
import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';

interface AppBannersProps {
  disablePreRegistrationWarning?: boolean;
  disableMinAccessLevelWarning?: boolean;
}

/**
 * The banners about the state of the whole app, below the header. Each window shows them once: `AppView` draws them for a
 * screen, and a split view draws them across both panes in place of its screens.
 */
export const AppBanners = ({
  disablePreRegistrationWarning = false,
  disableMinAccessLevelWarning = false,
}: AppBannersProps) => {
  const {disruptionDetected} = useSwiftarrQueryClient();
  const {preRegistrationMode} = usePreRegistration();

  return (
    <>
      {preRegistrationMode && !disablePreRegistrationWarning && <PreRegistrationWarningView />}
      {!disableMinAccessLevelWarning && <MinAccessLevelWarningView />}
      {disruptionDetected && <ConnectionDisruptedWarningView />}
    </>
  );
};
