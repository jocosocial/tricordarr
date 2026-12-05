import {useCallback} from 'react';

import {useConfig} from '#src/Context/Contexts/ConfigContext';
import {useEndOfShipDay} from '#src/Hooks/Time/useEndOfShipDay';
import {alertDismissTimezoneWarning} from '#src/Libraries/Alerts/SettingsAlerts';

/**
 * Returns a callback that asks the user whether to dismiss the time zone warning for today or
 * permanently, and persists the choice. Shared by every place the warning can be dismissed.
 *
 * "Today" ends at the end of the current ship day (see useEndOfShipDay).
 *
 * @param callbacks Optional hooks run after the config is updated, for callers that mirror it in local state.
 */
export const useDismissTimezoneWarning = (callbacks?: {onToday?: () => void; onPermanent?: () => void}) => {
  const {updateAppConfig} = useConfig();
  const getEndOfShipDay = useEndOfShipDay();

  return useCallback(
    () =>
      alertDismissTimezoneWarning(
        () => {
          updateAppConfig({
            timezoneWarningSnoozeUntil: getEndOfShipDay(),
            forceShowTimezoneWarning: false,
          });
          callbacks?.onToday?.();
        },
        () => {
          updateAppConfig({
            silenceTimezoneWarnings: true,
            forceShowTimezoneWarning: false,
            timezoneWarningSnoozeUntil: undefined,
          });
          callbacks?.onPermanent?.();
        },
      ),
    [callbacks, getEndOfShipDay, updateAppConfig],
  );
};
