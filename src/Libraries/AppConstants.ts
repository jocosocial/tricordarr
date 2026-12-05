/**
 * Values the app ships with that no code or screen writes. They are not stored, so a release that
 * changes one takes effect on every install. Anything a person can change belongs in AppConfig.
 */
export const AppConstants = {
  /** Default server for a new session. */
  serverUrl: __DEV__ ? 'https://beta.twitarr.com' : 'https://app.twitarr.com',
  /** The server people on land (before boarding) use. */
  preRegistrationServerUrl: 'https://start.twitarr.com',
  urlPrefix: '/api/v3',
  /** Bump to run setup (OOBE) again on every install. */
  oobeExpectedVersion: 3,
  /** Timeout (ms) for read requests. See `APIClientConfig.mutationTimeout` for writes. */
  requestTimeout: 10000,
  /**
   * How long (ms) to suppress the generic error Snackbar after a server URL switch begins,
   * to give the maintenance-mode check a chance to resolve before other mounted queries'
   * transient 401s surface as scary errors. Cleared earlier once the swap settles; this is
   * just the fallback ceiling.
   */
  serverSwitchGracePeriod: 10000,
  /**
   * Minimum touchable size (dp/pt) of a tap target, per Apple's HIG (44pt). Material says 48dp. Grow the touchable
   * area, not the icon, to reach it.
   */
  minTouchTarget: 44,
} as const;
