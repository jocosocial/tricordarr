import {ClientAppPlatform} from '#src/Enums/ClientAppPlatform';

/**
 * Display helpers for the platforms a client app is available on.
 */
export const ClientAppPlatformHelpers = {
  /** Every platform, in the order the app's links are shown. */
  all: [ClientAppPlatform.web, ClientAppPlatform.ios, ClientAppPlatform.android, ClientAppPlatform.other] as const,

  /** User-facing name of a platform. */
  getLabel: (platform: ClientAppPlatform): string => {
    switch (platform) {
      case ClientAppPlatform.web:
        return 'Web';
      case ClientAppPlatform.ios:
        return 'iOS';
      case ClientAppPlatform.android:
        return 'Android';
      case ClientAppPlatform.other:
        return 'Other';
    }
  },
} as const;
