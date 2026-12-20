import React from 'react';

import {BaseWarningView} from '#src/Components/Views/Warnings/BaseWarningView';
import {useTime} from '#src/Context/Contexts/TimeContext';
import {useDismissTimezoneWarning} from '#src/Hooks/Time/useDismissTimezoneWarning';
import {useOpenDestination} from '#src/Hooks/UI/useOpenDestination';
import {useOpenExternalUrl} from '#src/Hooks/UI/useOpenExternalUrl';
import {getClockWarningMessage} from '#src/Libraries/Time/ClockSkew';
import {appSiteUrl} from '#src/Libraries/UrlParser';

/**
 * Banner shown when the device clock is wrong by more than a few minutes, a different problem from the zone: the advice
 * is to fix Date & Time, not the zone. Shares the zone banner's silence and snooze settings. Tapping opens the time zone
 * screen, which shows the measured difference.
 */
const ClockWarningView = () => {
  const {showClockWarning, clockSkewMs} = useTime();
  const openDestination = useOpenDestination();
  const onDismiss = useDismissTimezoneWarning();

  return (
    <BaseWarningView
      variant={'negative'}
      title={'Device Clock Warning!'}
      message={clockSkewMs === undefined ? '' : getClockWarningMessage(clockSkewMs)}
      visible={showClockWarning}
      onPress={() => openDestination('time')}
      onDismiss={onDismiss}
    />
  );
};

/**
 * Banner shown when the device time zone does not match the server. Tapping opens the time zone screen.
 * Long-pressing opens the server's time page in the WebView, for debugging.
 * Dismissal (for today or permanently) is persisted in AppConfig; re-enable it from Settings > Time.
 */
export const TimezoneWarningView = () => {
  const openUrl = useOpenExternalUrl();
  const {showTimeZoneWarning} = useTime();
  const openDestination = useOpenDestination();
  const onPress = () => openDestination('time');

  // The WebView seems to be reporting the wrong time. It sticks with a device default
  // and not what its currently set to.
  // This here for debugging.
  const onLongPress = () => openUrl(appSiteUrl('time'));

  const onDismiss = useDismissTimezoneWarning();

  return (
    <>
      <BaseWarningView
        variant={'negative'}
        title={'Time Zone Warning!'}
        message={'Your device is in a different time zone than the server.'}
        visible={showTimeZoneWarning}
        onPress={onPress}
        onLongPress={onLongPress}
        onDismiss={onDismiss}
      />
      <ClockWarningView />
    </>
  );
};
