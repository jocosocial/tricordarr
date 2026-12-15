/**
 * Consistent place for tracking storage key locations.
 * This is also a lazy way out of handling user upgrades from year to year.
 * I don't want to write migrations for AppConfig.
 * https://github.com/jocosocial/tricordarr/issues/145
 */
export const StorageKeys = {
  // Device-wide config.
  APP_CONFIG: 'APP_CONFIG_V4',
  ACCOUNTS: 'ACCOUNTS_V2',
  SESSIONS: 'SESSIONS_V3',
  SERVER_PROFILES: 'SERVER_PROFILES_V1',
  OOBE_COMPLETED_VERSION: 'APP_OOBE_COMPLETED_VERSION_V1',
  LAST_SESSION_ID: 'LAST_SESSION_ID_V1',
  // Epoch milliseconds of the last time the local notification log was cleared (a small scalar).
  NOTIFICATION_LOG_CLEARED_AT: 'NOTIFICATION_LOG_CLEARED_AT_V1',
} as const;

/**
 * Per-account storage keys: a token and cookie in SecureStore.
 */
export const AccountStorageKeys = {
  token: (accountID: string) => `ACCOUNT_TOKEN_V1_${accountID}`,
  // Raw swiftarr_session webview cookie value, so it can be put back when switching to the account.
  cookie: (accountID: string) => `ACCOUNT_COOKIE_V1_${accountID}`,
} as const;

/**
 * Per-session composer draft keys (AsyncStorage). One key per draft holds its text and metadata;
 * the photos live in files, see ComposerDraftImageStorage.
 */
export const ComposerDraftStorageKeys = {
  draft: (sessionID: string, draftID: string) => `COMPOSER_DRAFT_V1_${sessionID}_${draftID}`,
  sessionPrefix: (sessionID: string) => `COMPOSER_DRAFT_V1_${sessionID}_`,
} as const;
