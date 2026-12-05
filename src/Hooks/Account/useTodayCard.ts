import {useCallback} from 'react';

import {useTodaySettings} from '#src/Hooks/Account/useTodaySettings';
import {useEndOfShipDay} from '#src/Hooks/Time/useEndOfShipDay';
import {alertDismissTodayCard, alertDismissTodayCardOrToday} from '#src/Libraries/Alerts/SettingsAlerts';
import {isTodayCardVisible, type TodayCardKey} from '#src/Libraries/AppConfig';
import useDateTime from '#src/Libraries/DateTime';
import {getTodayCardInfo} from '#src/Libraries/TodayCards';

/**
 * Whether a Today card should show for the current account, and a `dismiss` that asks the user (for good, or also for
 * today if the card allows it) and saves the answer. `canDismiss` is false for an anonymous session, which has no
 * account to remember the choice; cards leave their X off then.
 */
export const useTodayCard = (card: TodayCardKey) => {
  const {today, canEdit, setCardShown, snoozeCard} = useTodaySettings();
  const getEndOfShipDay = useEndOfShipDay();
  // Re-evaluate every minute so an expired snooze brings the card back without a restart.
  const now = useDateTime('minute');
  const info = getTodayCardInfo(card);

  const dismiss = useCallback(() => {
    if (info.snoozable) {
      alertDismissTodayCardOrToday(
        info.title,
        () => snoozeCard(card, getEndOfShipDay()),
        () => setCardShown(card, false),
      );
    } else {
      alertDismissTodayCard(info.title, () => setCardShown(card, false));
    }
  }, [card, getEndOfShipDay, info.snoozable, info.title, setCardShown, snoozeCard]);

  return {visible: isTodayCardVisible(today, card, now.getTime()), canDismiss: canEdit, dismiss};
};
