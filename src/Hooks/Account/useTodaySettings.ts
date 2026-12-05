import {useCallback, useMemo} from 'react';

import {useSession} from '#src/Context/Contexts/SessionContext';
import {type AccountToday, defaultAccountToday, type TodayCardKey} from '#src/Libraries/AppConfig';
import {createLogger} from '#src/Libraries/Logger';

const logger = createLogger('useTodaySettings.ts');

/**
 * The current account's Today screen settings and setters. An anonymous session has no account to hold them, so
 * `canEdit` is false and the controls are disabled (or not drawn) there.
 */
export const useTodaySettings = () => {
  const {currentAccount, updateAccountToday} = useSession();
  const accountID = currentAccount?.accountID;

  const today: AccountToday = useMemo(() => currentAccount?.today ?? defaultAccountToday(), [currentAccount?.today]);

  /**
   * Show or hide a card for good. Showing also lifts any "for today" snooze, which would keep it hidden.
   */
  const setCardShown = useCallback(
    (card: TodayCardKey, shown: boolean) => {
      if (!accountID) {
        logger.warn('No account, cannot change Today settings.');
        return;
      }
      updateAccountToday(accountID, {
        hidden: {[card]: !shown},
        ...(shown ? {snoozedUntil: {[card]: undefined}} : {}),
      }).catch(error => logger.error('Failed to update Today settings:', error));
    },
    [accountID, updateAccountToday],
  );

  /**
   * Hide a card until the given epoch milliseconds.
   */
  const snoozeCard = useCallback(
    (card: TodayCardKey, until: number) => {
      if (!accountID) {
        logger.warn('No account, cannot change Today settings.');
        return;
      }
      updateAccountToday(accountID, {snoozedUntil: {[card]: until}}).catch(error =>
        logger.error('Failed to update Today settings:', error),
      );
    },
    [accountID, updateAccountToday],
  );

  /**
   * Dismiss one announcement. `activeIDs` are the announcements the server currently lists; dismissed IDs not among
   * them have expired and are dropped so the list does not grow forever.
   */
  const dismissAnnouncement = useCallback(
    (id: number, activeIDs: number[]) => {
      if (!accountID) {
        logger.warn('No account, cannot change Today settings.');
        return;
      }
      const kept = today.dismissedAnnouncements.filter(d => activeIDs.includes(d) && d !== id);
      updateAccountToday(accountID, {dismissedAnnouncements: [...kept, id]}).catch(error =>
        logger.error('Failed to update Today settings:', error),
      );
    },
    [accountID, today.dismissedAnnouncements, updateAccountToday],
  );

  return useMemo(
    () => ({today, canEdit: !!currentAccount, setCardShown, snoozeCard, dismissAnnouncement}),
    [today, currentAccount, setCardShown, snoozeCard, dismissAnnouncement],
  );
};
