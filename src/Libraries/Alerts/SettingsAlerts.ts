import {Alert} from 'react-native';

/**
 * Confirms permanently deleting all log files.
 */
export const alertClearLogs = (onConfirm: () => void, onCancel?: () => void): void => {
  Alert.alert('Clear All Logs', 'Are you sure you want to delete all log files? This cannot be undone.', [
    {text: 'Close', style: 'cancel', onPress: onCancel},
    {text: 'Delete', style: 'destructive', onPress: onConfirm},
  ]);
};

/**
 * Confirms permanently deleting the notification log.
 */
export const alertClearNotificationLog = (onConfirm: () => void, onCancel?: () => void): void => {
  Alert.alert(
    'Clear Notification Log',
    'Are you sure you want to delete the notification log? This cannot be undone.',
    [
      {text: 'Close', style: 'cancel', onPress: onCancel},
      {text: 'Delete', style: 'destructive', onPress: onConfirm},
    ],
  );
};

/**
 * Warns that disabling pre-registration mode may cause unexpected behavior.
 */
export const alertDisablePreRegistration = (onConfirm: () => void, onCancel?: () => void): void => {
  Alert.alert(
    'Disable Pre-Registration',
    'Disabling pre-registration mode may cause unexpected behavior and voids your nonexistent warranty. Continue?',
    [
      {text: 'Close', style: 'cancel', onPress: onCancel},
      {text: 'Disable', onPress: onConfirm},
    ],
  );
};

/**
 * Confirms permanently hiding the Maintenance Mode warning banner.
 */
export const alertDismissMinAccessWarning = (onConfirm: () => void, onCancel?: () => void): void => {
  Alert.alert(
    'Hide Maintenance Mode Warning',
    'Permanently hide this warning? You can turn it back on later in Cruise Settings.',
    [
      {text: 'No', style: 'cancel', onPress: onCancel},
      {text: 'Yes', onPress: onConfirm},
    ],
  );
};

/**
 * Asks whether to dismiss the time zone warnings for the rest of the day or permanently.
 */
export const alertDismissTimezoneWarning = (
  onToday: () => void,
  onPermanent: () => void,
  onCancel?: () => void,
): void => {
  Alert.alert(
    'Dismiss Time Zone Warning',
    'Hide time zone warnings for today only, or permanently? You can turn them back on later in Time Settings.',
    [
      {text: 'Cancel', style: 'cancel', onPress: onCancel},
      {text: 'Today Only', onPress: onToday},
      {text: 'Permanently', onPress: onPermanent},
    ],
  );
};

/**
 * Confirms permanently hiding a Today card. They can turn it back on in Today Settings.
 */
export const alertDismissTodayCard = (title: string, onConfirm: () => void, onCancel?: () => void): void => {
  Alert.alert(
    `Hide ${title}`,
    'Permanently hide this card from the Today screen? You can turn it back on later in Today Settings.',
    [
      {text: 'Cancel', style: 'cancel', onPress: onCancel},
      {text: 'Hide', onPress: onConfirm},
    ],
  );
};

/**
 * Asks whether to hide a Today card for the rest of the day or permanently.
 */
export const alertDismissTodayCardOrToday = (
  title: string,
  onToday: () => void,
  onPermanent: () => void,
  onCancel?: () => void,
): void => {
  Alert.alert(
    `Hide ${title}`,
    'Hide this card for today only, or permanently? You can turn it back on later in Today Settings.',
    [
      {text: 'Cancel', style: 'cancel', onPress: onCancel},
      {text: 'Today Only', onPress: onToday},
      {text: 'Permanently', onPress: onPermanent},
    ],
  );
};

/**
 * Confirms removing the stored Sched API key from this device.
 */
export const alertClearSchedApiKey = (onConfirm: () => void, onCancel?: () => void): void => {
  Alert.alert(
    'Clear Sched API Key',
    'The key will be removed from this device. You will need to enter it again to fetch the schedule from Sched through this device. Continue?',
    [
      {text: 'Cancel', style: 'cancel', onPress: onCancel},
      {text: 'Clear', style: 'destructive', onPress: onConfirm},
    ],
  );
};
