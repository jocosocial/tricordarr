import {useCallback, useEffect, useMemo, useState} from 'react';

import {useSession} from '#src/Context/Contexts/SessionContext';
import {createLogger} from '#src/Libraries/Logger';
import {SessionStorage} from '#src/Libraries/Storage/SessionStorage';

const logger = createLogger('useSchedApiKey.ts');

type SchedApiKeyListener = (accountID: string, schedApiKey: string | null) => void;

/**
 * Every mounted useSchedApiKey, so a save in Cruise Settings reaches the Schedule Manager screen
 * while both are on the stack. The key itself is never held here, only passed through.
 */
const listeners = new Set<SchedApiKeyListener>();

const notifyListeners = (accountID: string, schedApiKey: string | null) => {
  listeners.forEach(listener => listener(accountID, schedApiKey));
};

/**
 * The current account's sched.com API key and ways to change it. The key is a secret kept in secure
 * storage beside the account's token and is never sent by Swiftarr. It is deliberately not held in
 * React Query, whose cache is persisted to disk, and must not be logged.
 *
 * An anonymous session has no account to hold a key, so `hasAccount` is false and the setters do nothing.
 */
export const useSchedApiKey = () => {
  const {currentAccount} = useSession();
  const accountID = currentAccount?.accountID;
  const [schedApiKey, setStoredKey] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(!!accountID);

  useEffect(() => {
    let cancelled = false;
    if (!accountID) {
      setStoredKey(null);
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    SessionStorage.getSchedApiKeyForAccount(accountID)
      .then(key => {
        if (!cancelled) {
          setStoredKey(key);
          setIsLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [accountID]);

  useEffect(() => {
    const listener: SchedApiKeyListener = (changedAccountID, key) => {
      if (changedAccountID === accountID) {
        setStoredKey(key);
      }
    };
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, [accountID]);

  /**
   * Stores the key, or removes it when the value is blank.
   */
  const setSchedApiKey = useCallback(
    async (value: string) => {
      if (!accountID) {
        return;
      }
      const key = value.trim();
      await SessionStorage.setSchedApiKeyForAccount(accountID, key);
      notifyListeners(accountID, key || null);
    },
    [accountID],
  );

  /**
   * Removes the stored key.
   */
  const clearSchedApiKey = useCallback(async () => {
    if (!accountID) {
      return;
    }
    try {
      await SessionStorage.clearSchedApiKeyForAccount(accountID);
    } catch (error) {
      logger.error('Failed to clear the Sched API key');
      throw error;
    }
    notifyListeners(accountID, null);
  }, [accountID]);

  return useMemo(
    () => ({schedApiKey, isLoading, hasAccount: !!accountID, setSchedApiKey, clearSchedApiKey}),
    [schedApiKey, isLoading, accountID, setSchedApiKey, clearSchedApiKey],
  );
};
