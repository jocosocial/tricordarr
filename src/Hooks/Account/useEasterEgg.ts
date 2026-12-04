import {useCallback, useMemo} from 'react';

import {useSession} from '#src/Context/Contexts/SessionContext';
import {createLogger} from '#src/Libraries/Logger';

const logger = createLogger('useEasterEgg.ts');

/**
 * Whether the Easter egg is on for the current account, and a setter. Off for an anonymous
 * session, which has no account to hold it (`canEdit`).
 */
export const useEasterEgg = () => {
  const {currentAccount, updateAccountSettings} = useSession();
  const accountID = currentAccount?.accountID;

  const setEnableEasterEgg = useCallback(
    (enableEasterEgg: boolean) => {
      if (!accountID) {
        logger.warn('No account, cannot change the Easter egg setting.');
        return;
      }
      updateAccountSettings(accountID, {enableEasterEgg}).catch(error =>
        logger.error('Failed to update the Easter egg setting:', error),
      );
    },
    [accountID, updateAccountSettings],
  );

  return useMemo(
    () => ({enableEasterEgg: currentAccount?.enableEasterEgg ?? false, canEdit: !!currentAccount, setEnableEasterEgg}),
    [currentAccount, setEnableEasterEgg],
  );
};
