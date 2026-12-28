import React from 'react';

import {BaseWarningView} from '#src/Components/Views/Warnings/BaseWarningView';
import {useTime} from '#src/Context/Contexts/TimeContext';
import {useDismissTimezoneWarning} from '#src/Hooks/Time/useDismissTimezoneWarning';
import {useOpenDestination} from '#src/Hooks/UI/useOpenDestination';
import {getClockWarningMessage} from '#src/Libraries/Time/ClockSkew';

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
 * Dismissal (for today or permanently) is persisted in AppConfig; re-enable it from Settings > Time.
 */
export const TimezoneWarningView = () => {
  const {showTimeZoneWarning} = useTime();
  const openDestination = useOpenDestination();
  const onPress = () => openDestination('time');

  const onDismiss = useDismissTimezoneWarning();

  return (
    <>
      <BaseWarningView
        variant={'negative'}
        title={'Time Zone Warning!'}
        message={'Your device is in a different time zone than the server.'}
        visible={showTimeZoneWarning}
        onPress={onPress}
        onDismiss={onDismiss}
      />
      <ClockWarningView />
    </>
  );
};
