import React, {
  type PropsWithChildren,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import {v4 as uuidv4} from 'uuid';

import {
  SessionContext,
  type SessionContextType,
  type SignInOptions,
  type SwitchOptions,
  type SwitchResult,
} from '#src/Context/Contexts/SessionContext';
import {selectCurrentSession, type SessionAction, type SessionState} from '#src/Context/State/SessionState';
import {SessionStore} from '#src/Context/State/SessionStore';
import {MAX_ACCOUNTS, MAX_ACCOUNTS_MESSAGE} from '#src/Libraries/Account';
import {
  type AccountNotificationsPatch,
  type AccountTodayPatch,
  defaultAccountNotifications,
  defaultAccountToday,
} from '#src/Libraries/AppConfig';
import {AppConstants} from '#src/Libraries/AppConstants';
import {createLogger} from '#src/Libraries/Logger';
import {stashNavigationState} from '#src/Libraries/NavigationRef';
import type {ServerProfilePatch} from '#src/Libraries/ServerProfile';
import {normalizeServerUrl} from '#src/Libraries/ServerUrl';
import {loadSessionData} from '#src/Libraries/Storage/SessionLoader';
import {SessionStorage} from '#src/Libraries/Storage/SessionStorage';
import {fetchWhoami} from '#src/Queries/ServerAuth';
import type {TokenStringData} from '#src/Structs/ControllerStructs';
import type {Account} from '#src/Structs/SessionStructs';

const logger = createLogger('SessionProvider.tsx');

/**
 * SessionProvider owns accounts, sessions and server profiles in a reducer-backed store read via
 * useSyncExternalStore, so state access is synchronous and persistence happens in `dispatch`
 * (see SessionStore) rather than in an effect.
 *
 * Withholds children until the store has loaded from storage (same pattern as ConfigProvider) so
 * nothing fires against a default server while a real session is still hydrating.
 *
 * Architecture based on Bluesky's session management:
 * https://github.com/bluesky-social/social-app/blob/55806f10870128f7702714b5968c64a0e908281e/src/state/session/index.tsx
 */
export const SessionProvider = ({children}: PropsWithChildren) => {
  // Create store instance (persists across renders)
  const [store] = useState(() => new SessionStore());

  // Subscribe to store changes using useSyncExternalStore for synchronous state access
  const state: SessionState = useSyncExternalStore(
    store.subscribe.bind(store),
    store.getState.bind(store),
    store.getState.bind(store), // Server snapshot (same as client for React Native)
  );

  const [pendingAccountID, setPendingAccountID] = useState<string | null>(null);
  // A ref as well as state: the race guard must see a switch that was accepted a moment ago in the
  // same tick, before React has re-rendered with the state value.
  const pendingRef = useRef<string | null>(null);
  const [freshServerSessionID, setFreshServerSessionID] = useState<string | null>(null);

  // Allow another switch once the last one has rendered. Every switch sets the pending ID in the same tick as it
  // changes the store, so when this runs the new session's subtree has mounted. It follows the pending ID, not the
  // session, because signing in again can keep the same session and the guard would then never lift.
  useEffect(() => {
    if (pendingAccountID !== null) {
      pendingRef.current = null;
      setPendingAccountID(null);
    }
  }, [pendingAccountID]);

  // Load from storage on mount.
  useEffect(() => {
    let cancelled = false;
    loadSessionData()
      .then(data => {
        if (!cancelled) {
          store.dispatch({type: 'loaded', ...data});
        }
      })
      .catch(error => {
        logger.error('Error loading sessions:', error);
        if (!cancelled) {
          // Still dispatch with empty state to mark as loaded.
          store.dispatch({
            type: 'loaded',
            accounts: [],
            sessions: [],
            serverProfiles: [],
            tokens: {},
            lastSessionID: null,
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [store]);

  const currentSession = useMemo(() => selectCurrentSession(state), [state]);

  const currentAccount = useMemo(
    () => state.accounts.find(a => a.accountID === currentSession?.accountID) ?? null,
    [state.accounts, currentSession],
  );

  const currentToken = useMemo(() => {
    if (!currentAccount || currentAccount.status !== 'signedIn') {
      return null;
    }
    return state.tokens[currentAccount.accountID] ?? null;
  }, [currentAccount, state.tokens]);

  const serverProfile = useMemo(
    () => state.serverProfiles.find(p => p.serverUrl === currentSession?.serverUrl) ?? null,
    [state.serverProfiles, currentSession?.serverUrl],
  );

  const currentUserID = currentToken ? (currentAccount?.userID ?? null) : null;
  const isLoggedIn = !!currentToken;

  /**
   * Dispatch with the non-deterministic inputs (time, a candidate session id) filled in.
   */
  const dispatchStamped = useCallback(
    <T extends SessionAction['type']>(
      build: (ctx: {now: string; newSessionID: string}) => Extract<SessionAction, {type: T}>,
    ) => {
      store.dispatch(build({now: new Date().toISOString(), newSessionID: uuidv4()}));
    },
    [store],
  );

  /**
   * Remember sessions created by an action as needing the server's client settings applied.
   */
  const trackFreshSession = useCallback(
    (beforeIDs: Set<string>) => {
      const after = selectCurrentSession(store.getState());
      if (after && !beforeIDs.has(after.sessionID)) {
        setFreshServerSessionID(after.sessionID);
      }
    },
    [store],
  );

  /**
   * Shared shape of every switch: ignore if one is pending, freeze the visible screen, then
   * dispatch. Synchronous, because releasing the pending guard relies on the pending ID and the store changing in one
   * tick. The background push provider is device-wide and keyed by account, so it is left
   * running and re-synced by the new session's PushNotificationService. The keyed SessionBoundaryProvider remount does the rest.
   */
  const runSwitch = useCallback(
    (options: SwitchOptions | undefined, dispatch: () => void) => {
      options?.onSwitchStart?.();
      if (options?.preserveNavigation) {
        stashNavigationState();
      }
      const before = new Set(store.getState().sessions.map(s => s.sessionID));
      dispatch();
      trackFreshSession(before);
    },
    [store, trackFreshSession],
  );

  const switchToAccount = useCallback(
    async (accountID: string, options?: SwitchOptions): Promise<SwitchResult> => {
      if (pendingRef.current) {
        logger.debug('Switch already pending, ignoring switch to', accountID);
        return 'ignored';
      }
      const current = store.getState();
      const account = current.accounts.find(a => a.accountID === accountID);
      if (!account) {
        logger.warn('Attempted to switch to non-existent account:', accountID);
        return 'ignored';
      }
      if (account.status !== 'signedIn' || !current.tokens[accountID]) {
        return 'needs-login';
      }
      const target = [...current.sessions]
        .filter(s => s.accountID === accountID)
        .sort((a, b) => b.lastUsedAt.localeCompare(a.lastUsedAt))[0];
      if (!target) {
        logger.warn('Account has no session:', accountID);
        return 'ignored';
      }
      if (target.sessionID === current.currentSessionID) {
        return 'ignored';
      }
      pendingRef.current = accountID;
      setPendingAccountID(accountID);
      runSwitch(options, () =>
        store.dispatch({type: 'switched-to-session', sessionID: target.sessionID, now: new Date().toISOString()}),
      );
      return 'switched';
    },
    [store, runSwitch],
  );

  const switchToSession = useCallback(
    async (sessionID: string, options?: SwitchOptions) => {
      if (pendingRef.current) {
        return;
      }
      const current = store.getState();
      const target = current.sessions.find(s => s.sessionID === sessionID);
      if (!target) {
        logger.warn('Attempted to switch to non-existent session:', sessionID);
        return;
      }
      if (target.sessionID === current.currentSessionID) {
        return;
      }
      const pendingID = target.accountID ?? sessionID;
      pendingRef.current = pendingID;
      setPendingAccountID(pendingID);
      runSwitch(options, () => store.dispatch({type: 'switched-to-session', sessionID, now: new Date().toISOString()}));
    },
    [store, runSwitch],
  );

  /**
   * Pre-registration mode is the server's own setting, read from /client/settings once a session
   * on it loads. For a server nothing is known about yet, assume it from whether this is the
   * pre-registration server, so the new session does not start out in the wrong mode.
   */
  const seedServerProfile = useCallback(
    (serverUrl: string) => {
      const known = store.getState().serverProfiles.find(p => p.serverUrl === serverUrl);
      if (known?.preRegistrationMode !== undefined) {
        return;
      }
      store.dispatch({
        type: 'server-profile-updated',
        serverUrl,
        patch: {preRegistrationMode: serverUrl === normalizeServerUrl(AppConstants.preRegistrationServerUrl)},
        now: new Date().toISOString(),
      });
    },
    [store],
  );

  const switchToServer = useCallback(
    async (serverUrl: string, options?: SwitchOptions) => {
      if (pendingRef.current) {
        return;
      }
      const normalized = normalizeServerUrl(serverUrl);
      const current = selectCurrentSession(store.getState());
      if (current && current.accountID === null && current.serverUrl === normalized) {
        return;
      }
      seedServerProfile(normalized);
      pendingRef.current = normalized;
      setPendingAccountID(normalized);
      runSwitch(options, () =>
        dispatchStamped(({now, newSessionID}) => ({
          type: 'switched-to-server',
          serverUrl: normalized,
          newSessionID,
          boardFromSessionID: options?.boardFromSessionID,
          now,
        })),
      );
    },
    [store, runSwitch, dispatchStamped, seedServerProfile],
  );

  /**
   * Shared first half of signIn and addAccount: enforce the account cap, read whoami, build the
   * account record and store its site cookie.
   */
  const prepareAccount = useCallback(
    async (serverUrl: string, token: TokenStringData, options?: SignInOptions) => {
      const normalized = normalizeServerUrl(serverUrl);
      // Backstop for the entry points that already hide adding an account at the cap. Signing in to
      // an account the device already holds is always allowed.
      if (
        store.getState().accounts.length >= MAX_ACCOUNTS &&
        !store.getState().accounts.some(a => a.serverUrl === normalized && a.userID === token.userID)
      ) {
        throw new Error(MAX_ACCOUNTS_MESSAGE);
      }
      // The whoami read is best effort: a login that succeeded must not fail because this did.
      let username = '';
      let accessLevel = token.accessLevel;
      try {
        const whoami = await fetchWhoami(normalized, AppConstants.urlPrefix, token.token, AppConstants.requestTimeout);
        username = whoami.username;
        accessLevel = whoami.accessLevel;
      } catch (error) {
        logger.warn('Unable to read whoami during sign in:', error);
      }

      seedServerProfile(normalized);
      const now = new Date().toISOString();
      const existing = store.getState().accounts.find(a => a.serverUrl === normalized && a.userID === token.userID);
      const account: Account = {
        accountID: existing?.accountID ?? uuidv4(),
        serverUrl: normalized,
        userID: token.userID,
        username,
        accessLevel,
        status: 'signedIn',
        notifications: existing?.notifications ?? defaultAccountNotifications(),
        today: existing?.today ?? defaultAccountToday(),
        dismissMinAccessWarning: existing?.dismissMinAccessWarning ?? false,
        createdAt: now,
        lastUsedAt: now,
      };
      if (options?.siteCookie) {
        try {
          await SessionStorage.setCookieForAccount(account.accountID, options.siteCookie);
        } catch (error) {
          logger.error('Failed to store site cookie:', error);
        }
      }
      return {normalized, account, now};
    },
    [store, seedServerProfile],
  );

  const signIn = useCallback(
    async (serverUrl: string, token: TokenStringData, options?: SignInOptions): Promise<Account> => {
      const {normalized, account, now} = await prepareAccount(serverUrl, token, options);

      // Block switches for the instant the scope remounts, same as the explicit switches.
      pendingRef.current = normalized;
      setPendingAccountID(normalized);
      const before = new Set(store.getState().sessions.map(s => s.sessionID));
      store.dispatch({
        type: 'account-signed-in',
        account,
        token,
        newSessionID: uuidv4(),
        boardFromSessionID: options?.boardFromSessionID,
        now,
      });
      trackFreshSession(before);
      const stored = store.getState().accounts.find(a => a.serverUrl === normalized && a.userID === token.userID);
      return stored ?? account;
    },
    [store, trackFreshSession, prepareAccount],
  );

  const addAccount = useCallback(
    async (serverUrl: string, token: TokenStringData, options?: SignInOptions): Promise<Account> => {
      const {normalized, account, now} = await prepareAccount(serverUrl, token, options);
      // No pending switch and no fresh-session tracking: the active session does not change.
      store.dispatch({type: 'account-signed-in', account, token, newSessionID: uuidv4(), activate: false, now});
      const stored = store.getState().accounts.find(a => a.serverUrl === normalized && a.userID === token.userID);
      return stored ?? account;
    },
    [store, prepareAccount],
  );

  const signOut = useCallback(
    async (accountID?: string) => {
      const target = accountID ?? selectCurrentSession(store.getState())?.accountID;
      if (!target) {
        logger.error('Cannot sign out: no account');
        return;
      }
      const before = new Set(store.getState().sessions.map(s => s.sessionID));
      dispatchStamped(({now, newSessionID}) => ({type: 'account-signed-out', accountID: target, newSessionID, now}));
      trackFreshSession(before);
    },
    [store, dispatchStamped, trackFreshSession],
  );

  const removeAccount = useCallback(
    async (accountID: string, options?: SwitchOptions) => {
      const isCurrent = selectCurrentSession(store.getState())?.accountID === accountID;
      if (isCurrent) {
        options?.onSwitchStart?.();
      }
      const before = new Set(store.getState().sessions.map(s => s.sessionID));
      dispatchStamped(({now, newSessionID}) => ({type: 'account-removed', accountID, newSessionID, now}));
      trackFreshSession(before);
    },
    [store, dispatchStamped, trackFreshSession],
  );

  const removeSession = useCallback(
    async (sessionID: string, options?: SwitchOptions) => {
      const isCurrent = store.getState().currentSessionID === sessionID;
      if (isCurrent) {
        options?.onSwitchStart?.();
      }
      store.dispatch({type: 'session-removed', sessionID, now: new Date().toISOString()});
    },
    [store],
  );

  const updateAccountNotifications = useCallback(
    async (accountID: string, patch: AccountNotificationsPatch) => {
      store.dispatch({type: 'notifications-updated', accountID, patch});
    },
    [store],
  );

  const updateAccountToday = useCallback(
    async (accountID: string, patch: AccountTodayPatch) => {
      store.dispatch({type: 'today-updated', accountID, patch});
    },
    [store],
  );

  const updateAccountSettings = useCallback(
    async (accountID: string, patch: Partial<Pick<Account, 'dismissMinAccessWarning'>>) => {
      store.dispatch({type: 'account-settings-updated', accountID, patch});
    },
    [store],
  );

  const updateServerProfile = useCallback(
    async (serverUrl: string, patch: ServerProfilePatch, sourceSessionID?: string) => {
      dispatchStamped(({now}) => ({
        type: 'server-profile-updated',
        serverUrl: normalizeServerUrl(serverUrl),
        patch,
        sourceSessionID,
        now,
      }));
    },
    [dispatchStamped],
  );

  const setPreRegistrationOverride = useCallback(
    async (serverUrl: string, preRegistrationMode: boolean) => {
      const normalized = normalizeServerUrl(serverUrl);
      const reported = store.getState().serverProfiles.find(p => p.serverUrl === normalized)?.preRegistrationMode;
      dispatchStamped(({now}) => ({
        type: 'server-profile-updated',
        serverUrl: normalized,
        patch: {preRegistrationOverride: preRegistrationMode === (reported ?? false) ? undefined : preRegistrationMode},
        now,
      }));
    },
    [store, dispatchStamped],
  );

  const updateAccountIdentity = useCallback(
    async (
      accountID: string,
      patch: Partial<Pick<Account, 'username' | 'userImage' | 'accessLevel'>>,
      sourceSessionID: string,
    ) => {
      store.dispatch({type: 'account-updated', accountID, patch, sourceSessionID});
    },
    [store],
  );

  const markAccountRevoked = useCallback(
    async (accountID: string, sourceSessionID: string) => {
      const before = new Set(store.getState().sessions.map(s => s.sessionID));
      dispatchStamped(({now, newSessionID}) => ({
        type: 'account-revoked',
        accountID,
        newSessionID,
        sourceSessionID,
        now,
      }));
      trackFreshSession(before);
    },
    [store, dispatchStamped, trackFreshSession],
  );

  const clearAllSessions = useCallback(async () => {
    store.dispatch({type: 'cleared'});
  }, [store]);

  const clearFreshServerSession = useCallback(() => setFreshServerSessionID(null), []);

  const contextValue: SessionContextType = useMemo(
    () => ({
      currentSession,
      currentAccount,
      currentToken,
      currentUserID,
      accounts: state.accounts,
      sessions: state.sessions,
      serverProfiles: state.serverProfiles,
      serverProfile,
      isLoggedIn,
      isLoading: state.isLoading,
      pendingAccountID,
      freshServerSessionID,
      clearFreshServerSession,
      signIn,
      addAccount,
      signOut,
      switchToAccount,
      switchToSession,
      switchToServer,
      removeSession,
      removeAccount,
      updateAccountNotifications,
      updateAccountSettings,
      updateAccountToday,
      updateServerProfile,
      setPreRegistrationOverride,
      updateAccountIdentity,
      markAccountRevoked,
      clearAllSessions,
      getTokenForAccount: SessionStorage.getTokenForAccount,
    }),
    [
      currentSession,
      currentAccount,
      currentToken,
      currentUserID,
      state.accounts,
      state.sessions,
      state.serverProfiles,
      state.isLoading,
      serverProfile,
      isLoggedIn,
      pendingAccountID,
      freshServerSessionID,
      clearFreshServerSession,
      signIn,
      addAccount,
      signOut,
      switchToAccount,
      switchToSession,
      switchToServer,
      removeSession,
      removeAccount,
      updateAccountNotifications,
      updateAccountSettings,
      updateAccountToday,
      updateServerProfile,
      setPreRegistrationOverride,
      updateAccountIdentity,
      markAccountRevoked,
      clearAllSessions,
    ],
  );

  // Match ConfigProvider: do not mount children until storage has been read.
  // https://github.com/jocosocial/tricordarr/issues/564
  if (state.isLoading) {
    logger.debug('Sessions are not ready.');
    return null;
  }

  return <SessionContext.Provider value={contextValue}>{children}</SessionContext.Provider>;
};
