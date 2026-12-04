import moment from 'moment-timezone';

import {isAccountPreRegistration} from '#src/Libraries/Account';
import {type AppConfig, getAppConfig} from '#src/Libraries/AppConfig';
import {AppConstants} from '#src/Libraries/AppConstants';
import {resolveServerProfile} from '#src/Libraries/ServerProfile';
import {SessionStorage} from '#src/Libraries/Storage/SessionStorage';
import type {Account, ServerProfile} from '#src/Structs/SessionStructs';

/**
 * An account the native background service connects for, as accepted by
 * `NativeTricordarrModule.syncPushAccounts` on both platforms. `accountID` is the
 * `Account.accountID`; native treats it as an opaque key.
 */
export interface PushAccount {
  accountID: string;
  userID: string;
  username: string;
  serverUrl: string;
  urlPrefix: string;
  token: string;
  enabled: boolean;
  prefs: {
    pushNotifications: Record<string, boolean>;
    muteNotificationsUntil?: number;
  };
  /** The networks the account's server is on. iOS only runs its extension while joined to one. */
  wifiNetworkNames: string[];
  /**
   * Epoch ms after which Android must not restart the worker on its own (boot, app update). Absent
   * means no limit: the device is set to keep running, or its server's cruise dates are not known.
   */
  autoStartUntil?: number;
}

/**
 * Everything `selectPushAccounts` decides from, already read out of storage.
 */
export interface PushAccountInputs {
  appConfig: AppConfig;
  oobeCompletedVersion: number;
  accounts: Account[];
  serverProfiles: ServerProfile[];
  /** The account of the current session, or null when it is anonymous or there is none. */
  activeAccountID: string | null;
  /** Bearer tokens by accountID. An account with no entry is skipped. */
  tokens: Record<string, string | undefined>;
}

/**
 * The account of the current session, for addressing its notifications on the native side.
 * Reads storage so it works outside React.
 */
export const getCurrentPushAccountID = async (): Promise<string | undefined> => {
  const session = await SessionStorage.getCurrentSession();
  return session?.accountID ?? undefined;
};

/**
 * When the cruise on a server ends: its start day plus its length, in the port's timezone. Undefined
 * until the server's /client/settings have been mirrored into the profile.
 */
export const cruiseEndMs = (profile?: ServerProfile): number | undefined => {
  if (!profile?.cruiseStartDateStr || !profile.cruiseLength || !profile.portTimeZoneID) {
    return undefined;
  }
  const end = moment
    .tz(profile.cruiseStartDateStr, 'YYYY-MM-DD', profile.portTimeZoneID)
    .add(profile.cruiseLength, 'days');
  return end.isValid() ? end.valueOf() : undefined;
};

/**
 * Decide which accounts get a background notification socket. The active account always does;
 * any other signed-in account does only if it opted in with `backgroundNotifications`. Nothing
 * does until setup is complete or while the background worker is switched off, and never an
 * account on a server in pre-registration mode.
 */
export const selectPushAccounts = (inputs: PushAccountInputs): PushAccount[] => {
  const {appConfig, oobeCompletedVersion, accounts, serverProfiles, activeAccountID, tokens} = inputs;
  if (!appConfig.enableBackgroundWorker || oobeCompletedVersion < AppConstants.oobeExpectedVersion) {
    return [];
  }
  const pushAccounts: PushAccount[] = [];
  for (const account of accounts) {
    const token = tokens[account.accountID];
    const {notifications} = account;
    const profile = serverProfiles.find(p => p.serverUrl === account.serverUrl);
    const isActive = account.accountID === activeAccountID;
    if (account.status !== 'signedIn' || !token || isAccountPreRegistration(account, serverProfiles)) {
      continue;
    }
    if (!isActive && !notifications.backgroundNotifications) {
      continue;
    }
    pushAccounts.push({
      accountID: account.accountID,
      userID: account.userID,
      username: account.username,
      serverUrl: account.serverUrl,
      urlPrefix: AppConstants.urlPrefix,
      token,
      enabled: appConfig.enableNotificationSocket,
      prefs: {
        pushNotifications: {...notifications.pushNotifications},
        muteNotificationsUntil: notifications.muteNotificationsUntil,
      },
      // The account's own server supplies the list, with the same defaults the settings screen shows.
      wifiNetworkNames: [...resolveServerProfile(profile).wifiNetworkNames],
      autoStartUntil: appConfig.keepRunningAfterCruise ? undefined : cruiseEndMs(profile),
    });
  }
  return pushAccounts;
};

/**
 * The accounts the background service should hold sockets for, read from storage so it works
 * outside React.
 */
export const buildPushAccounts = async (): Promise<PushAccount[]> => {
  const [appConfig, oobeCompletedVersion, accounts, serverProfiles, session] = await Promise.all([
    getAppConfig(),
    SessionStorage.getOobeCompletedVersion(),
    SessionStorage.getAccounts(),
    SessionStorage.getServerProfiles(),
    SessionStorage.getCurrentSession(),
  ]);
  const tokens: PushAccountInputs['tokens'] = {};
  await Promise.all(
    accounts.map(async account => {
      tokens[account.accountID] = (await SessionStorage.getTokenForAccount(account.accountID))?.token;
    }),
  );
  return selectPushAccounts({
    appConfig,
    oobeCompletedVersion,
    accounts,
    serverProfiles,
    activeAccountID: session?.accountID ?? null,
    tokens,
  });
};
