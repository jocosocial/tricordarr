/**
 * The platform a client app runs on.
 * Matches Swiftarr's `ClientAppPlatform`.
 */
export enum ClientAppPlatform {
  web = 'web',
  ios = 'ios',
  android = 'android',
  /// Anything that isn't a website, iOS, or Android app (desktop apps, bots, etc.)
  other = 'other',
}

/**
 * Platforms accepted by the client app list filter (`ClientAppListQuery.platform`). Matches
 * Swiftarr's `ClientAppPlatformFilter`: every `ClientAppPlatform` plus `all`.
 */
export enum ClientAppPlatformFilter {
  /** Every app, regardless of platform. */
  all = 'all',
  web = 'web',
  ios = 'ios',
  android = 'android',
  other = 'other',
}
