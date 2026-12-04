import {useCallback, useMemo, useState} from 'react';

import {useSession} from '#src/Context/Contexts/SessionContext';
import {createLogger} from '#src/Libraries/Logger';

const logger = createLogger('useDismissMinAccessWarning.ts');

/**
 * Whether the current account has hidden the maintenance mode banner, and a setter. It is stored
 * with the account, so it follows the account and not the server. An anonymous session has no
 * account to hold it: there the choice only lasts while the caller stays mounted.
 */
export const useDismissMinAccessWarning = () => {
  const {currentAccount, updateAccountSettings} = useSession();
  const accountID = currentAccount?.accountID;
  const [dismissedWithoutAccount, setDismissedWithoutAccount] = useState(false);

  const setDismissMinAccessWarning = useCallback(
    (dismissMinAccessWarning: boolean) => {
      if (!accountID) {
        setDismissedWithoutAccount(dismissMinAccessWarning);
        return;
      }
      updateAccountSettings(accountID, {dismissMinAccessWarning}).catch(error =>
        logger.error('Failed to update the maintenance mode dismissal:', error),
      );
    },
    [accountID, updateAccountSettings],
  );

  return useMemo(
    () => ({
      dismissMinAccessWarning: currentAccount ? currentAccount.dismissMinAccessWarning : dismissedWithoutAccount,
      setDismissMinAccessWarning,
    }),
    [currentAccount, dismissedWithoutAccount, setDismissMinAccessWarning],
  );
};
