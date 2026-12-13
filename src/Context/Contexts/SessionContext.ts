import {createContext, useContext} from 'react';

import type {AccountNotificationsPatch, AccountTodayPatch} from '#src/Libraries/AppConfig';
import type {ServerProfilePatch} from '#src/Libraries/ServerProfile';
import type {TokenStringData} from '#src/Structs/ControllerStructs';
import type {Account, ServerProfile, Session} from '#src/Structs/SessionStructs';

/**
 * Result of asking to switch accounts. 'needs-login' means the target has no usable token (signed
 * out or revoked), so nothing changed and the caller should open the login form for it.
 */
export type SwitchResult = 'switched' | 'needs-login' | 'ignored';

export interface SignInOptions {
  /**
   * The swiftarr_session webview cookie from the site login. Stored with the account before the
   * switch so AccountCookieSync finds it when the new scope mounts.
   */
  siteCookie?: string | null;
  /**
   * Boarding: the pre-registration session this sign-in replaces. Everything on that session's
   * server is deleted in the same step, and the new account inherits the notification settings of that session's account.
   */
  boardFromSessionID?: string;
}

export interface SwitchOptions {
  /**
   * Called after the switch is accepted and before anything is torn down. Freeze the visible
   * screen so it does not flash the new account's (or no account's) state.
   */
  onSwitchStart?: () => void;
  /**
   * Restore the navigation stack after the keyed remount instead of starting from the root's
   * initial route. For flows that switch mid-stack (the OOBE server step).
   */
  preserveNavigation?: boolean;
  /**
   * Boarding without an account (switchToServer only): the pre-registration session being left.
   * Everything on that session's server is deleted in the same step.
   */
  boardFromSessionID?: string;
}

export interface SessionContextType {
  currentSession: Session | null;
  /** Account of the current session; null when anonymous. */
  currentAccount: Account | null;
  /** The current account's token. Null when anonymous, signed out or revoked. */
  currentToken: TokenStringData | null;
  /** Convenience: currentAccount?.userID. Kept because ~30 files use it. */
  currentUserID: string | null;
  /** Most recently used first. */
  accounts: Account[];
  sessions: Session[];
  serverProfiles: ServerProfile[];
  /** Profile of currentSession's server, if one has been recorded. */
  serverProfile: ServerProfile | null;
  isLoggedIn: boolean;
  isLoading: boolean;
  /** An account switch is in flight. Further switches are ignored until it settles. */
  pendingAccountID: string | null;
  /**
   * Session just created by a server switch or first sign-in, whose server's client settings
   * have not been read through it yet. ClientSettingsProvider consumes it.
   */
  freshServerSessionID: string | null;
  clearFreshServerSession: () => void;

  /**
   * Record a login: reads /user/whoami, upserts the account on (serverUrl, userID), finds or
   * creates its session and switches to it.
   */
  signIn: (serverUrl: string, token: TokenStringData, options?: SignInOptions) => Promise<Account>;
  /**
   * Record a login like `signIn` but stay on the current session: the account, its token and its
   * session are stored and the account appears in the account lists, nothing switches. Switching
   * to it later needs no password.
   */
  addAccount: (serverUrl: string, token: TokenStringData, options?: SignInOptions) => Promise<Account>;
  /** Clear one account's token (the current one by default) and keep its row. */
  signOut: (accountID?: string) => Promise<void>;
  switchToAccount: (accountID: string, options?: SwitchOptions) => Promise<SwitchResult>;
  switchToSession: (sessionID: string, options?: SwitchOptions) => Promise<void>;
  /** Switch to the anonymous session for a server, creating it if needed. */
  switchToServer: (serverUrl: string, options?: SwitchOptions) => Promise<void>;
  /** Delete a session (and its cache file) without touching its account. For anonymous server sessions. */
  removeSession: (sessionID: string, options?: SwitchOptions) => Promise<void>;
  /** Delete an account, its token, notification settings and sessions (with their cache files). */
  removeAccount: (accountID: string, options?: SwitchOptions) => Promise<void>;
  updateAccountNotifications: (accountID: string, patch: AccountNotificationsPatch) => Promise<void>;
  /** Change the account's Today screen settings. Components use `useTodaySettings()` and `useTodayCard()`. */
  updateAccountToday: (accountID: string, patch: AccountTodayPatch) => Promise<void>;
  /** Change per-account settings other than notifications. Components use `useEasterEgg()` and `useDismissMinAccessWarning()`. */
  updateAccountSettings: (
    accountID: string,
    patch: Partial<Pick<Account, 'enableEasterEgg' | 'dismissMinAccessWarning'>>,
  ) => Promise<void>;
  /**
   * Merge a patch into a server's profile. Components use `useServerProfile()` instead. Pass
   * `sourceSessionID` from asynchronous callers so a late result is dropped once that session is
   * no longer current.
   */
  updateServerProfile: (serverUrl: string, patch: ServerProfilePatch, sourceSessionID?: string) => Promise<void>;
  /**
   * Locally force pre-registration mode on or off for a server, whatever the server reports.
   * Forcing it to what the server reports clears the override.
   */
  setPreRegistrationOverride: (serverUrl: string, preRegistrationMode: boolean) => Promise<void>;
  /** Record fields learned from whoami. Ignored if `sourceSessionID` is no longer current. */
  updateAccountIdentity: (
    accountID: string,
    patch: Partial<Pick<Account, 'username' | 'userImage' | 'accessLevel'>>,
    sourceSessionID: string,
  ) => Promise<void>;
  /** A token route returned 401. Ignored if `sourceSessionID` is no longer current. */
  markAccountRevoked: (accountID: string, sourceSessionID: string) => Promise<void>;
  /** Wipe all account-model storage. Only CriticalErrorView's reset uses this. */
  clearAllSessions: () => Promise<void>;
  /** For background code and mark-as-read, which cannot rely on the in-memory state. */
  getTokenForAccount: (accountID: string) => Promise<TokenStringData | null>;
}

export const SessionContext = createContext<SessionContextType>({
  currentSession: null,
  currentAccount: null,
  currentToken: null,
  currentUserID: null,
  accounts: [],
  sessions: [],
  serverProfiles: [],
  serverProfile: null,
  isLoggedIn: false,
  isLoading: true,
  pendingAccountID: null,
  freshServerSessionID: null,
  clearFreshServerSession: () => {},
  signIn: async () => {
    throw new Error('SessionProvider not initialized');
  },
  addAccount: async () => {
    throw new Error('SessionProvider not initialized');
  },
  signOut: async () => {},
  switchToAccount: async () => 'ignored',
  switchToSession: async () => {},
  switchToServer: async () => {},
  removeSession: async () => {},
  removeAccount: async () => {},
  updateAccountNotifications: async () => {},
  updateAccountToday: async () => {},
  updateAccountSettings: async () => {},
  updateServerProfile: async () => {},
  setPreRegistrationOverride: async () => {},
  updateAccountIdentity: async () => {},
  markAccountRevoked: async () => {},
  clearAllSessions: async () => {},
  getTokenForAccount: async () => null,
});

export const useSession = () => useContext(SessionContext);
