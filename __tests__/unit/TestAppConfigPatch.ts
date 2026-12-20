const mockAsyncStore = new Map<string, string>();

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(async (key: string) => mockAsyncStore.get(key) ?? null),
    setItem: jest.fn(async (key: string, value: string) => {
      mockAsyncStore.set(key, value);
    }),
    removeItem: jest.fn(async (key: string) => {
      mockAsyncStore.delete(key);
    }),
  },
}));

jest.mock('react-native-device-info', () => ({
  __esModule: true,
  default: {getVersion: () => '1.0.0', getBuildNumber: () => '1'},
}));

jest.mock('#src/Libraries/Logger', () => ({
  createLogger: () => ({debug: jest.fn(), info: jest.fn(), warn: jest.fn(), error: jest.fn()}),
}));

import {DeviceConfigStore} from '#src/Context/State/DeviceConfigStore';
import {
  applyAccountNotificationsPatch,
  applyAppConfigPatch,
  defaultAccountNotifications,
  defaultAppConfig,
  getAppConfig,
  reviveAccountNotifications,
} from '#src/Libraries/AppConfig';
import {resolveServerProfile} from '#src/Libraries/ServerProfile';

describe('applyAppConfigPatch', () => {
  it('changes only the fields it names', () => {
    const next = applyAppConfigPatch(defaultAppConfig, {skipThumbnails: false});
    expect(next.skipThumbnails).toBe(false);
    expect({...next, skipThumbnails: defaultAppConfig.skipThumbnails}).toEqual(defaultAppConfig);
  });

  it('merges nested groups one level deep', () => {
    const next = applyAppConfigPatch(defaultAppConfig, {schedule: {hidePastLfgs: true}});
    expect(next.schedule).toEqual({...defaultAppConfig.schedule, hidePastLfgs: true});
  });

  it('has no late day flip setting: the server decides the day boundary', () => {
    expect(defaultAppConfig.schedule).not.toHaveProperty('enableLateDayFlip');
  });

  it('can set an optional field to undefined', () => {
    const snoozed = applyAppConfigPatch(defaultAppConfig, {timezoneWarningSnoozeUntil: 5});
    const cleared = applyAppConfigPatch(snoozed, {timezoneWarningSnoozeUntil: undefined});
    expect(cleared.timezoneWarningSnoozeUntil).toBeUndefined();
    const sortCleared = applyAppConfigPatch(
      applyAppConfigPatch(defaultAppConfig, {userPreferences: {defaultForumSortOrder: 'title' as never}}),
      {userPreferences: {defaultForumSortOrder: undefined}},
    );
    expect(sortCleared.userPreferences.defaultForumSortOrder).toBeUndefined();
  });

  it('defaults the text size to Default (null) and patches it one level deep', () => {
    expect(defaultAppConfig.accessibility.textScale).toBeNull();
    const patched = applyAppConfigPatch(defaultAppConfig, {accessibility: {textScale: 1.5}});
    expect(patched.accessibility).toEqual({...defaultAppConfig.accessibility, textScale: 1.5});
    const cleared = applyAppConfigPatch(patched, {accessibility: {textScale: null}});
    expect(cleared.accessibility.textScale).toBeNull();
  });

  it('does not mutate its input', () => {
    const before = JSON.stringify(defaultAppConfig);
    applyAppConfigPatch(defaultAppConfig, {accessibility: {darkMode: true}, userPreferences: {autosavePhotos: false}});
    expect(JSON.stringify(defaultAppConfig)).toBe(before);
  });

  it('holds no server facts, notification settings or constants', () => {
    for (const key of [
      'cruiseStartDate',
      'cruiseLength',
      'wifiNetworkNames',
      'dismissMinAccessWarning',
      'pushNotifications',
      'muteNotifications',
      'backgroundNotifications',
      'serverUrl',
      'urlPrefix',
      'oobeExpectedVersion',
      'defaultPreferences',
    ]) {
      expect(defaultAppConfig).not.toHaveProperty(key);
    }
    expect(defaultAppConfig.apiClientConfig).not.toHaveProperty('requestTimeout');
  });
});

describe('account notifications', () => {
  it('a toggle persists as a new object and leaves the defaults alone', () => {
    const before = defaultAccountNotifications();
    const after = applyAccountNotificationsPatch(before, {pushNotifications: {forumMention: false}});
    expect(after.pushNotifications.forumMention).toBe(false);
    expect(before.pushNotifications.forumMention).toBe(true);
    expect(defaultAccountNotifications().pushNotifications.forumMention).toBe(true);
    expect(after.pushNotifications).not.toBe(before.pushNotifications);
  });

  it('each call to the defaults returns an independent object', () => {
    expect(defaultAccountNotifications().pushNotifications).not.toBe(defaultAccountNotifications().pushNotifications);
  });

  it('revival fills in a push type the stored copy lacks', () => {
    const revived = reviveAccountNotifications({
      backgroundNotifications: false,
      pushNotifications: {forumMention: false} as never,
    });
    expect(revived.backgroundNotifications).toBe(false);
    expect(revived.pushNotifications.forumMention).toBe(false);
    expect(revived.pushNotifications.fezUnreadMsg).toBe(true);
  });
});

describe('DeviceConfigStore', () => {
  beforeEach(() => mockAsyncStore.clear());

  it('applies each patch to the current value, so two writes in one tick both land', () => {
    const store = new DeviceConfigStore(defaultAppConfig);
    store.update({schedule: {hidePastLfgs: true}});
    store.update({schedule: {compactThemeEvents: false}});
    expect(store.getState().schedule.hidePastLfgs).toBe(true);
    expect(store.getState().schedule.compactThemeEvents).toBe(false);
  });

  it('persists in order and flush waits for it', async () => {
    const store = new DeviceConfigStore(defaultAppConfig);
    store.update({logLevel: 3 as never});
    store.update({skipThumbnails: false});
    await store.flush();
    const stored = JSON.parse(mockAsyncStore.get('APP_CONFIG_V4') ?? 'null');
    expect(stored.skipThumbnails).toBe(false);
    expect(stored.logLevel).toBe(3);
    expect((await getAppConfig()).skipThumbnails).toBe(false);
  });

  it('notifies subscribers and skips a patch that changes nothing', async () => {
    const store = new DeviceConfigStore(defaultAppConfig);
    const listener = jest.fn();
    store.subscribe(listener);
    store.update({skipThumbnails: defaultAppConfig.skipThumbnails});
    expect(listener).not.toHaveBeenCalled();
    store.update({skipThumbnails: !defaultAppConfig.skipThumbnails});
    expect(listener).toHaveBeenCalledTimes(1);
    await store.flush();
    expect(mockAsyncStore.size).toBe(1);
  });

  it('stores the schema under a new key and ignores the old one', async () => {
    mockAsyncStore.set('APP_CONFIG_V3', JSON.stringify({skipThumbnails: false}));
    expect((await getAppConfig()).skipThumbnails).toBe(defaultAppConfig.skipThumbnails);
  });
});

describe('a stored config that still has the removed enableLateDayFlip', () => {
  beforeEach(() => mockAsyncStore.clear());

  it('loads, keeping every other schedule setting', async () => {
    mockAsyncStore.set('APP_CONFIG_V4', JSON.stringify({schedule: {enableLateDayFlip: false, hidePastLfgs: true}}));
    const config = await getAppConfig();
    expect(config.schedule.hidePastLfgs).toBe(true);
    expect(config.schedule.compactThemeEvents).toBe(defaultAppConfig.schedule.compactThemeEvents);
  });
});

describe('a stored config that still has the removed manualTimeOffset', () => {
  beforeEach(() => mockAsyncStore.clear());

  it('loads and keeps every other setting', async () => {
    mockAsyncStore.set('APP_CONFIG_V4', JSON.stringify({manualTimeOffset: 60, skipThumbnails: true}));
    const config = await getAppConfig();
    expect(config.skipThumbnails).toBe(true);
    expect(config.enableDeveloperOptions).toBe(defaultAppConfig.enableDeveloperOptions);
  });
});

describe('resolveServerProfile', () => {
  const profile = {serverUrl: 'https://x', wifiNetworkNames: [], updatedAt: 'x'};

  it('fills gaps with defaults when the server has reported nothing', () => {
    const resolved = resolveServerProfile(null);
    expect(resolved.cruiseLength).toBe(8);
    expect(resolved.portTimeZoneID).toBe('America/New_York');
    expect(resolved.canonicalHostnames).toEqual(['twitarr.com']);
  });

  it('uses the day boundary hour the server reported, 0 included', () => {
    expect(resolveServerProfile({...profile, dayBoundaryHour: 5}).dayBoundaryHour).toBe(5);
    expect(resolveServerProfile({...profile, dayBoundaryHour: 0}).dayBoundaryHour).toBe(0);
  });

  it('falls back to a 3 AM day boundary for a server that does not send it', () => {
    expect(resolveServerProfile(profile).dayBoundaryHour).toBe(3);
    expect(resolveServerProfile(null).dayBoundaryHour).toBe(3);
  });

  it('prefers what the server reported and derives the start date in the port time zone', () => {
    const resolved = resolveServerProfile({
      ...profile,
      cruiseStartDateStr: '2026-03-01',
      cruiseLength: 5,
      portTimeZoneID: 'America/New_York',
      canonicalHostnames: ['joco.example'],
    });
    expect(resolved.cruiseLength).toBe(5);
    expect(resolved.canonicalHostnames).toEqual(['joco.example']);
    expect(resolved.cruiseStartDate.toISOString()).toBe('2026-03-01T05:00:00.000Z');
  });

  it('does not write anything: a sparse stored profile stays sparse', () => {
    const sparse = {...profile, wifiNetworkNames: ['Ship']};
    resolveServerProfile(sparse);
    expect(sparse).not.toHaveProperty('cruiseStartDateStr');
  });
});

describe('navRailExpanded', () => {
  it('defaults to collapsed on a device that never chose', () => {
    expect(defaultAppConfig.userPreferences.navRailExpanded).toBe(false);
  });

  it('persists a change through the preferences patch without touching its siblings', () => {
    const next = applyAppConfigPatch(defaultAppConfig, {userPreferences: {navRailExpanded: true}});
    expect(next.userPreferences.navRailExpanded).toBe(true);
    expect(next.userPreferences.showScrollButton).toBe(defaultAppConfig.userPreferences.showScrollButton);
  });

  it('is filled in as collapsed for a stored config saved before it existed', async () => {
    mockAsyncStore.set(
      'APP_CONFIG_V4',
      JSON.stringify({skipThumbnails: false, userPreferences: {showScrollButton: false}}),
    );
    const config = await getAppConfig();
    expect(config.userPreferences.navRailExpanded).toBe(false);
    expect(config.userPreferences.showScrollButton).toBe(false);
  });
});
