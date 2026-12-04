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
