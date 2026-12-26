import {HttpStatusCode, isAxiosError} from 'axios';

import {SwiftarrClientApp, SwiftarrFeature} from '#src/Enums/AppFeatures';
import {UserAccessLevel} from '#src/Enums/UserAccessLevel';
import {UserAccessLevelHelpers} from '#src/Helpers/Enums/UserAccessLevelHelpers';
import type {ClientSettingsData, DisabledFeature} from '#src/Structs/ControllerStructs';

/**
 * What Swiftarr means when it refuses a user a whole area. The rules are in
 * `docs/conventions/data/server-access.md`.
 */

/** The accounts Swiftarr lets into a feature it has turned off for everyone. */
const DISABLED_FEATURE_EXEMPT_USERNAMES: readonly string[] = ['THO', 'admin'];

/** The features whose chats Swiftarr serves from the LFG endpoints, so turning LFGs off takes them down too. */
const LFG_SERVED_FEATURES: readonly SwiftarrFeature[] = [SwiftarrFeature.seamail, SwiftarrFeature.personalevents];

/**
 * True when the server may have refused because of who the user is. Maintenance mode is one cause, but the same status
 * also covers a single forum or profile the user can't see, so check the client settings before acting on it.
 */
export const isAccessRefusedError = (error: unknown): boolean => {
  const status = isAxiosError(error) ? error.response?.status : undefined;
  return status === HttpStatusCode.Unauthorized || status === HttpStatusCode.Forbidden;
};

/** True when the server refused because the feature is turned off. It uses this status for nothing else. */
export const isFeatureDisabledError = (error: unknown): boolean =>
  isAxiosError(error) && error.response?.status === HttpStatusCode.UnavailableForLegalReasons;

/**
 * The account token the server turned down, or undefined when the refusal wasn't about one. A request that carried a token
 * only gets this status when the token is revoked or its account is banned, in maintenance mode too.
 */
export const getRejectedToken = (error: unknown): string | undefined => {
  if (!isAxiosError(error) || error.response?.status !== HttpStatusCode.Unauthorized) {
    return undefined;
  }
  const [scheme, token] = String(error.config?.headers?.Authorization ?? '').split(' ');
  return scheme === 'Bearer' && token ? token : undefined;
};

/** The lowest access level the server lets in. */
export const getMinAccessLevel = (settings?: ClientSettingsData): UserAccessLevel =>
  (settings?.minAccessLevel as UserAccessLevel | undefined) ?? UserAccessLevel.banned;

/**
 * Whether the server is in maintenance mode. Pre-registration also raises the minimum level, but it has its own rules and
 * its own checkpoint.
 */
export const isServerRestricted = (settings?: ClientSettingsData): boolean =>
  !!settings && getMinAccessLevel(settings) !== UserAccessLevel.banned && !settings.enablePreregistration;

/** Whether maintenance mode keeps this user out. `accessLevel` is undefined for someone who is signed out. */
export const isBlockedByMaintenance = ({
  isRestricted,
  minAccessLevel,
  accessLevel,
}: {
  isRestricted: boolean;
  minAccessLevel: UserAccessLevel;
  accessLevel?: UserAccessLevel;
}): boolean =>
  isRestricted && (accessLevel === undefined || !UserAccessLevelHelpers.hasAccess(accessLevel, minAccessLevel));

/**
 * The entries of the server's disabled list that apply to this user. A feature turned off for one app only is that app's
 * to enforce, for everyone, because the server keeps answering.
 */
export const getApplicableDisabledFeatures = (disabled: DisabledFeature[], username?: string): DisabledFeature[] => {
  const isExempt = username !== undefined && DISABLED_FEATURE_EXEMPT_USERNAMES.includes(username);
  return isExempt ? disabled.filter(({appName}) => appName !== SwiftarrClientApp.all) : disabled;
};

/**
 * Whether the disabled list can account for the server refusing this user a feature. Only what is off for every app can,
 * because the server enforces nothing else.
 */
export const isRefusalExplained = (disabled: DisabledFeature[], username?: string): boolean =>
  getApplicableDisabledFeatures(disabled, username).some(({appName}) => appName === SwiftarrClientApp.all);

/** Whether `disabled` turns `feature` off for `app`, by name or along with something it depends on. */
export const isFeatureDisabledForApp = (
  disabled: DisabledFeature[],
  feature: SwiftarrFeature,
  app: SwiftarrClientApp,
): boolean =>
  disabled.some(({appName, featureName}) => {
    if (appName !== app && appName !== SwiftarrClientApp.all) {
      return false;
    }
    if (featureName === feature || featureName === SwiftarrFeature.all) {
      return true;
    }
    return (
      appName === SwiftarrClientApp.all &&
      featureName === SwiftarrFeature.friendlyfez &&
      LFG_SERVED_FEATURES.includes(feature)
    );
  });
