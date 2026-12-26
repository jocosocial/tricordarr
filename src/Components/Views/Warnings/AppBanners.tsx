import React from 'react';

import {ConnectionDisruptedWarningView} from '#src/Components/Views/Warnings/ConnectionDisruptedWarningView';
import {MinAccessLevelWarningView} from '#src/Components/Views/Warnings/MinAccessLevelWarningView';
import {PreRegistrationWarningView} from '#src/Components/Views/Warnings/PreRegistrationWarningView';
import {TimezoneWarningView} from '#src/Components/Views/Warnings/TimezoneWarningView';
import {usePreRegistration} from '#src/Context/Contexts/PreRegistrationContext';
import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';

interface AppBannersProps {
  disablePreRegistrationWarning?: boolean;
  disableMinAccessLevelWarning?: boolean;
  /** The screen shows times on the ship (`isTimeRoute`), so a wrong time zone or clock matters on it. */
  showsTimes?: boolean;
}

/**
 * The banners about something that is true whatever the screen is about: the state of the app, the server or the device.
 * They are below the header, and each window shows them once. `AppView` draws them for a screen, and a split view draws
 * them across both panes in place of its screens. A screen never draws one itself. See "Banners" in
 * docs/conventions/interface/screens.md.
 */
export const AppBanners = ({
  disablePreRegistrationWarning = false,
  disableMinAccessLevelWarning = false,
  showsTimes = false,
}: AppBannersProps) => {
  const {disruptionDetected} = useSwiftarrQueryClient();
  const {preRegistrationMode} = usePreRegistration();

  return (
    <>
      {preRegistrationMode && !disablePreRegistrationWarning && <PreRegistrationWarningView />}
      {!disableMinAccessLevelWarning && <MinAccessLevelWarningView />}
      {disruptionDetected && <ConnectionDisruptedWarningView />}
      {showsTimes && <TimezoneWarningView />}
    </>
  );
};
