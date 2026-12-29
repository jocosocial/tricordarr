import React from 'react';

import {ConnectionDisruptedWarningView} from '#src/Components/Views/Warnings/ConnectionDisruptedWarningView';
import {EventFeedbackHostWarningView} from '#src/Components/Views/Warnings/EventFeedbackHostWarningView';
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
  /** The screen is for the hosts of events (`isEventHostRoute`), not the people who attended. */
  forEventHosts?: boolean;
}

/**
 * The banners that two screens side by side would both show: the state of the app, the server or the device, and what a
 * route says about itself in the route table.
 * They are below the header, and each window shows them once. `AppView` draws them for a screen, and a split view draws
 * them across both panes in place of its screens. A screen never draws one itself. See "Banners" in
 * docs/conventions/interface/screens.md.
 */
export const AppBanners = ({
  disablePreRegistrationWarning = false,
  disableMinAccessLevelWarning = false,
  showsTimes = false,
  forEventHosts = false,
}: AppBannersProps) => {
  const {disruptionDetected} = useSwiftarrQueryClient();
  const {preRegistrationMode} = usePreRegistration();

  return (
    <>
      {preRegistrationMode && !disablePreRegistrationWarning && <PreRegistrationWarningView />}
      {!disableMinAccessLevelWarning && <MinAccessLevelWarningView />}
      {disruptionDetected && <ConnectionDisruptedWarningView />}
      {showsTimes && <TimezoneWarningView />}
      {forEventHosts && <EventFeedbackHostWarningView />}
    </>
  );
};
