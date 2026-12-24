import React from 'react';
import {openSettings, RESULTS} from 'react-native-permissions';

import {BaseWarningView} from '#src/Components/Views/Warnings/BaseWarningView';
import {usePermissions} from '#src/Context/Contexts/PermissionsContext';
import {createLogger} from '#src/Libraries/Logger';

const logger = createLogger('NotificationPermissionWarningView.tsx');

/**
 * Banner shown when the app may not post notifications, which also keeps the background worker from
 * running. Pressing it opens the system's notification settings for the app.
 */
export const NotificationPermissionWarningView = () => {
  const {notificationPermissionStatus} = usePermissions();

  // Matches what `startPushProvider` accepts.
  const permissionNeeded =
    !!notificationPermissionStatus &&
    notificationPermissionStatus !== RESULTS.UNAVAILABLE &&
    notificationPermissionStatus !== RESULTS.GRANTED;

  return (
    <BaseWarningView
      variant={'negative'}
      title={'Notifications Not Allowed'}
      message={'The background worker cannot run until this app may send notifications. Tap to open settings.'}
      visible={permissionNeeded}
      onPress={() => {
        openSettings('notifications').catch(error => logger.error('Failed to open notification settings', error));
      }}
    />
  );
};
