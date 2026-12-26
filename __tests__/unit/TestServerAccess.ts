import {AxiosError, type AxiosResponse, type InternalAxiosRequestConfig} from 'axios';

import {SwiftarrClientApp, SwiftarrFeature} from '#src/Enums/AppFeatures';
import {UserAccessLevel} from '#src/Enums/UserAccessLevel';
import {
  getApplicableDisabledFeatures,
  getRejectedToken,
  isAccessRefusedError,
  isBlockedByMaintenance,
  isFeatureDisabledError,
  isFeatureDisabledForApp,
  isRefusalExplained,
  isServerRestricted,
} from '#src/Libraries/Network/ServerAccess';
import type {RouteSpec} from '#src/Navigation/RouteTable/RouteSpec';
import {ROUTES} from '#src/Navigation/RouteTable/RouteTable';
import type {ClientSettingsData, DisabledFeature} from '#src/Structs/ControllerStructs';

const httpError = (status: number) =>
  new AxiosError('failed', undefined, undefined, undefined, {status} as AxiosResponse);

const settings = (minAccessLevel: string, enablePreregistration = false) =>
  ({minAccessLevel, enablePreregistration}) as ClientSettingsData;

const off = (appName: SwiftarrClientApp, featureName: SwiftarrFeature) => ({appName, featureName}) as DisabledFeature;

describe('refusals', () => {
  it('tells a disabled feature from a refusal that is about the user', () => {
    expect(isFeatureDisabledError(httpError(451))).toBe(true);
    expect(isAccessRefusedError(httpError(451))).toBe(false);
    // Signed in, then signed out.
    expect(isAccessRefusedError(httpError(403))).toBe(true);
    expect(isAccessRefusedError(httpError(401))).toBe(true);
    expect(isAccessRefusedError(httpError(404))).toBe(false);
    expect(isAccessRefusedError(new Error('Network Error'))).toBe(false);
  });
});

describe('a rejected token', () => {
  const refused = (status: number, authorization?: string, reason?: string) =>
    new AxiosError(
      'failed',
      undefined,
      {headers: {Authorization: authorization}} as unknown as InternalAxiosRequestConfig,
      undefined,
      {status, data: {reason}} as AxiosResponse,
    );

  it('is a 401 to a request that carried one, whatever the server says about it', () => {
    expect(getRejectedToken(refused(401, 'Bearer abc'))).toBe('abc');
    expect(getRejectedToken(refused(401, 'Bearer abc', 'Server is in maintenance mode; authorization required.'))).toBe(
      'abc',
    );
  });

  it('is not a refusal of someone signed out, a wrong password or a user below the access level', () => {
    expect(getRejectedToken(refused(401))).toBeUndefined();
    expect(getRejectedToken(refused(401, 'Basic abc'))).toBeUndefined();
    expect(getRejectedToken(refused(403, 'Bearer abc'))).toBeUndefined();
    expect(getRejectedToken(new Error('Network Error'))).toBeUndefined();
  });
});

describe('maintenance mode', () => {
  it('is a raised minimum level outside pre-registration', () => {
    expect(isServerRestricted(settings('moderator'))).toBe(true);
    expect(isServerRestricted(settings('banned'))).toBe(false);
    expect(isServerRestricted(settings('moderator', true))).toBe(false);
    expect(isServerRestricted(undefined)).toBe(false);
  });

  it('keeps out everyone below the level, and everyone signed out', () => {
    const mode = {isRestricted: true, minAccessLevel: UserAccessLevel.moderator};
    expect(isBlockedByMaintenance({...mode, accessLevel: UserAccessLevel.verified})).toBe(true);
    expect(isBlockedByMaintenance({...mode, accessLevel: UserAccessLevel.moderator})).toBe(false);
    expect(isBlockedByMaintenance(mode)).toBe(true);
    expect(isBlockedByMaintenance({...mode, isRestricted: false})).toBe(false);
  });

  it('leaves a way to get help, sign in and change servers, and hides content', () => {
    const opens = (name: keyof typeof ROUTES) => !!(ROUTES[name] as RouteSpec).opensInMaintenance;
    expect(opens('LoginScreen')).toBe(true);
    expect(opens('AccountsSettingsScreen')).toBe(true);
    expect(opens('ConfigServerUrlScreen')).toBe(true);
    expect(opens('SettingsScreen')).toBe(true);
    expect(opens('HelpIndexScreen')).toBe(true);
    expect(opens('SeamailChatScreen')).toBe(false);
    expect(opens('ForumThreadScreen')).toBe(false);
    expect(opens('EventScreen')).toBe(false);
    expect(opens('LfgListScreen')).toBe(false);
  });
});

describe('disabled features', () => {
  const {all, tricordarr, kraken} = SwiftarrClientApp;

  it('applies to the app it names, or to every app', () => {
    const disabled = [off(all, SwiftarrFeature.forums), off(kraken, SwiftarrFeature.karaoke)];
    expect(isFeatureDisabledForApp(disabled, SwiftarrFeature.forums, tricordarr)).toBe(true);
    expect(isFeatureDisabledForApp(disabled, SwiftarrFeature.karaoke, tricordarr)).toBe(false);
    expect(isFeatureDisabledForApp([off(tricordarr, SwiftarrFeature.all)], SwiftarrFeature.hunts, tricordarr)).toBe(
      true,
    );
  });

  it('takes the other chats down with LFGs only when the server itself refuses', () => {
    const {friendlyfez, seamail, personalevents, forums} = SwiftarrFeature;
    expect(isFeatureDisabledForApp([off(all, friendlyfez)], seamail, tricordarr)).toBe(true);
    expect(isFeatureDisabledForApp([off(all, friendlyfez)], personalevents, tricordarr)).toBe(true);
    expect(isFeatureDisabledForApp([off(all, friendlyfez)], forums, tricordarr)).toBe(false);
    expect(isFeatureDisabledForApp([off(tricordarr, friendlyfez)], seamail, tricordarr)).toBe(false);
    expect(isFeatureDisabledForApp([off(all, seamail)], friendlyfez, tricordarr)).toBe(false);
  });

  it('explains a refusal only with what the server enforces for this user', () => {
    expect(isRefusalExplained([off(all, SwiftarrFeature.forums)], 'sam')).toBe(true);
    expect(isRefusalExplained([off(all, SwiftarrFeature.forums)])).toBe(true);
    expect(isRefusalExplained([off(all, SwiftarrFeature.forums)], 'admin')).toBe(false);
    expect(isRefusalExplained([off(tricordarr, SwiftarrFeature.forums), off(kraken, SwiftarrFeature.all)])).toBe(false);
    expect(isRefusalExplained([])).toBe(false);
  });

  it('lets the accounts the server exempts into what is off for everyone, but not into what is off in this app', () => {
    const disabled = [off(all, SwiftarrFeature.forums), off(tricordarr, SwiftarrFeature.karaoke)];
    expect(getApplicableDisabledFeatures(disabled, 'admin')).toEqual([off(tricordarr, SwiftarrFeature.karaoke)]);
    expect(getApplicableDisabledFeatures(disabled, 'THO')).toEqual([off(tricordarr, SwiftarrFeature.karaoke)]);
    expect(getApplicableDisabledFeatures(disabled, 'sam')).toEqual(disabled);
    expect(getApplicableDisabledFeatures(disabled)).toEqual(disabled);
  });
});
