import {useCallback, useMemo} from 'react';

import {useSession} from '#src/Context/Contexts/SessionContext';
import type {AccountNotifications, AccountNotificationsPatch, PushNotificationConfig} from '#src/Libraries/AppConfig';
import {createLogger} from '#src/Libraries/Logger';

const logger = createLogger('useAccountNotifications.ts');

/**
 * The current account's notification settings and a patch-style setter. `notifications` is
 * undefined for an anonymous session, which has no account to hold them; the controls are
 * disabled then (`canEdit`).
 */
export const useAccountNotifications = () => {
  const {currentAccount, updateAccountNotifications: updateFor} = useSession();
  const accountID = currentAccount?.accountID;

  const updateAccountNotifications = useCallback(
    (patch: AccountNotificationsPatch) => {
      if (!accountID) {
        logger.warn('No account, cannot update notification settings.');
        return;
      }
      updateFor(accountID, patch).catch(error => logger.error('Failed to update notification settings:', error));
    },
    [accountID, updateFor],
  );

  const notifications: AccountNotifications | undefined = currentAccount?.notifications;

  /**
   * Whether one push notification type is on for the current account. Off with no account.
   */
  const isPushEnabled = useCallback(
    (type: keyof PushNotificationConfig) => notifications?.pushNotifications[type] ?? false,
    [notifications],
  );

  /**
   * Flip one push notification type for the current account.
   */
  const togglePush = useCallback(
    (type: keyof PushNotificationConfig) => {
      if (!notifications) {
        return;
      }
      updateAccountNotifications({pushNotifications: {[type]: !notifications.pushNotifications[type]}});
    },
    [notifications, updateAccountNotifications],
  );

  return useMemo(
    () => ({notifications, canEdit: !!currentAccount, isPushEnabled, togglePush, updateAccountNotifications}),
    [notifications, currentAccount, isPushEnabled, togglePush, updateAccountNotifications],
  );
};
