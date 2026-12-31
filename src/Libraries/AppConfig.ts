import AsyncStorage from '@react-native-async-storage/async-storage';
import DeviceInfo from 'react-native-device-info';

import type {ForumSort, ForumSortDirection} from '#src/Enums/ForumSortFilter';
import {ScheduleOverlapViewMode} from '#src/Enums/ScheduleOverlapViewMode';
import {TimeZoneLabelMode} from '#src/Enums/TimeZoneLabelMode';
import {LogLevel} from '#src/Libraries/Logger/types';
import {StorageKeys} from '#src/Libraries/Storage';
import {NotificationTypeData} from '#src/Structs/SocketStructs';

export type PushNotificationConfig = {
  [_key in `${NotificationTypeData}`]: boolean;
};

export interface APIClientConfig {
  defaultPageSize: number;
  cacheBuster: string;
  cacheTime: number;
  retry: number;
  staleTime: number;
  disruptionThreshold: number;
  /**
   * Timeout for write requests (POST/DELETE). Deliberately longer than requestTimeout: a write
   * that times out client-side may still have succeeded server-side, and the user retrying it is
   * exactly how duplicate posts happen on the ship network. See #533.
   */
  mutationTimeout: number;
  imageStaleTime: number;
}

export interface ScheduleConfig {
  eventsShowJoinedLfgs: boolean;
  eventsShowOpenLfgs: boolean;
  hidePastLfgs: boolean;
  overlapExcludeDurationHours: number;
  overlapViewMode: ScheduleOverlapViewMode;
  overlapOnlyYourEvents: boolean;
  compactThemeEvents: boolean;
  /** Day Planner style timelines open with Expand on. The header button still toggles it per visit. */
  expandTimelinesByDefault: boolean;
  timeZoneLabelMode: TimeZoneLabelMode;
  showMarkersOutsideCruiseWeek: boolean;
}

export interface AccessibilityConfig {
  useSystemTheme: boolean;
  darkMode: boolean;
  /**
   * Text size as a fraction of the app's base sizes (1 to 2, one of TEXT_SCALE_STOPS), replacing the device text size.
   * Null is Default: follow the device.
   */
  textScale: number | null;
}

/**
 * Some day this should be a part of Swiftarr.
 */
export interface UserPreferences {
  reverseSwipeOrientation: boolean;
  showScrollButton: boolean;
  /** Mark the edges of list rows that can be swiped. */
  showSwipeGrip: boolean;
  /** End list selection mode once a bulk action succeeds. */
  deselectOnAction: boolean;
  defaultForumSortOrder: ForumSort | undefined;
  defaultForumSortDirection: ForumSortDirection | undefined;
  highlightForumAlertWords: boolean;
  autosavePhotos: boolean;
  autoCompressOversizedImages: boolean;
  /** Show a post's images as one sideways-scrolling row rather than stacked. */
  imageGalleryView: boolean;
  /** Play animated images as soon as they show. Off, each one waits for its play button. */
  autoPlayAnimatedImages: boolean;
  shareOpensSheet: boolean;
  seamailIncludeLfgs: boolean;
  seamailIncludePrivateEvents: boolean;
  /**
   * Offer to queue or draft content when the server cannot be reached, and send queued content
   * automatically. An off switch in case the feature misbehaves on board.
   */
  enablePendingContent: boolean;
}

/**
 * Notification settings that belong to one account rather than to the device: which account may
 * buzz this phone is the one preference that differs between a personal and a moderator account.
 * Stored on the Account record (SessionStructs.ts). The server cannot hold them for us.
 */
export interface AccountNotifications {
  pushNotifications: PushNotificationConfig;
  /** Epoch milliseconds until which this account's notifications are muted. Undefined means not muted. */
  muteNotificationsUntil?: number;
  /**
   * Whether this account gets a background socket while it is not the active one. See
   * selectPushAccounts.
   */
  backgroundNotifications: boolean;
}

/**
 * The cards on the Today screen that the user can hide from the card itself or from Today Settings. Announcements,
 * the pre-registration card and the app update card cannot be dismissed, so none is here. The time zone
 * warning, the welcome card and the maintenance banner are not here: they are older settings that live where they
 * always have (see TodaySettingsScreen).
 */
export type TodayCardKey = 'header' | 'dailyTheme' | 'dayPlanner' | 'moderator' | 'twitarrTeam' | 'communitySupport';

/**
 * Today screen settings that belong to one account, since what a person wants on Today differs between a personal and
 * a moderator account. Stored on the Account record (SessionStructs.ts). Both maps are sparse: a card with no entry is
 * shown. Layout and sizing options for the screen can join these later.
 */
export interface AccountToday {
  /** Cards the user hid for good. */
  hidden: Partial<Record<TodayCardKey, boolean>>;
  /** Epoch milliseconds until which a card is hidden ("dismiss for today"). Past or missing means not snoozed. */
  snoozedUntil: Partial<Record<TodayCardKey, number>>;
}

/**
 * A change to AccountToday naming only the cards being changed. Both maps merge one level deep; set a snooze to
 * undefined to clear it.
 */
export interface AccountTodayPatch {
  hidden?: Partial<Record<TodayCardKey, boolean>>;
  snoozedUntil?: Partial<Record<TodayCardKey, number | undefined>>;
}

/**
 * The device-wide settings: everything a person configures that is the same whichever account or
 * server is in use. Stored as APP_CONFIG_V4. Notification settings live on the Account and what a
 * server reports lives in its ServerProfile (see useServerProfile), so neither is here.
 */
export interface AppConfig {
  enableBackgroundWorker: boolean;
  notificationPollInterval: number;
  enableNotificationPolling: boolean;
  enableNotificationSocket: boolean;
  enableFezSocket: boolean;
  fgsWorkerHealthTimer: number;
  enableDeveloperOptions: boolean;
  enableExperiments: boolean;
  schedule: ScheduleConfig;
  apiClientConfig: APIClientConfig;
  accessibility: AccessibilityConfig;
  skipThumbnails: boolean;
  imagePreloadDelaySeconds: number;
  userPreferences: UserPreferences;
  markReadCancelPush: boolean;
  forceShowTimezoneWarning: boolean;
  silenceTimezoneWarnings: boolean;
  /**
   * Epoch milliseconds until which the time zone warnings are hidden ("dismiss for today").
   * Stored as a number so the JSON-persisted config needs no revival. Undefined means not snoozed.
   */
  timezoneWarningSnoozeUntil?: number;
  dismissWelcomeAboard: boolean;
  /**
   * Whether the person has accepted the Holland America dining menus disclaimer (see `DINING_DISCLAIMERS`). Asked the
   * first time any dining screen opens, and not again.
   */
  acknowledgedDiningDisclaimer: boolean;
  /**
   * Whether the Android worker may restart itself on boot or app update after an
   * account's cruise is over. Off by default so phones do not keep launching it forever. Opening
   * the app still starts the worker either way. See selectPushAccounts.
   */
  keepRunningAfterCruise: boolean;
  logLevel: LogLevel;
}

/**
 * The groups of AppConfig that a patch merges one level deep instead of replacing.
 */
type NestedAppConfigKey = 'schedule' | 'apiClientConfig' | 'accessibility' | 'userPreferences';

/**
 * A change to AppConfig naming only the fields being changed. Nested groups are merged one level
 * deep, so `{schedule: {hidePastLfgs: true}}` leaves the rest of `schedule` alone.
 */
export type AppConfigPatch = Partial<Omit<AppConfig, NestedAppConfigKey>> & {
  [K in NestedAppConfigKey]?: Partial<AppConfig[K]>;
};

/**
 * A change to AccountNotifications. `pushNotifications` merges one level deep.
 */
export type AccountNotificationsPatch = Partial<Omit<AccountNotifications, 'pushNotifications'>> & {
  pushNotifications?: Partial<PushNotificationConfig>;
};

// Live here (rather than APIClient.ts) so AppConfig.ts doesn't import APIClient.ts, which
// would create a require cycle: Logger -> AppConfig -> APIClient -> QueryCacheStorage -> Logger.
export const defaultCacheTime = 1000 * 60 * 60 * 24 * 30; // 30 days
export const defaultStaleTime = 1000 * 60; // 60 seconds
export const defaultImageStaleTime = 1000 * 60 * 60 * 24 * 30; // 30 days

/**
 * The query cache buster a device starts with, until a developer busts the cache by hand (which stores a
 * new one). It has to be the same on every launch of a build, because a persisted cache is only restored
 * when its buster matches, and it changes with each release so a new version never reads a cache whose
 * shapes it may not understand.
 */
export const getDefaultCacheBuster = (): string => `${DeviceInfo.getVersion()}+${DeviceInfo.getBuildNumber()}`;

export const defaultAppConfig: AppConfig = {
  enableBackgroundWorker: true,
  notificationPollInterval: 120000, // 2 minutes
  enableNotificationPolling: true,
  enableNotificationSocket: true,
  enableFezSocket: true,
  fgsWorkerHealthTimer: 20000, // 20000 == 20 seconds
  enableDeveloperOptions: false,
  schedule: {
    hidePastLfgs: false,
    eventsShowJoinedLfgs: true,
    eventsShowOpenLfgs: false,
    overlapExcludeDurationHours: 4,
    overlapViewMode: ScheduleOverlapViewMode.timeline,
    overlapOnlyYourEvents: true,
    compactThemeEvents: true,
    expandTimelinesByDefault: false,
    timeZoneLabelMode: TimeZoneLabelMode.offset,
    showMarkersOutsideCruiseWeek: false,
  },
  apiClientConfig: {
    defaultPageSize: 50,
    cacheBuster: getDefaultCacheBuster(),
    cacheTime: defaultCacheTime,
    retry: 2, // 3 attempts total (initial, retry 1, retry 2)
    staleTime: defaultStaleTime,
    disruptionThreshold: 10,
    mutationTimeout: 30000,
    imageStaleTime: defaultImageStaleTime,
  },
  accessibility: {
    useSystemTheme: true,
    darkMode: false,
    textScale: null,
  },
  skipThumbnails: true,
  imagePreloadDelaySeconds: 2,
  userPreferences: {
    reverseSwipeOrientation: false,
    showScrollButton: true,
    showSwipeGrip: true,
    deselectOnAction: true,
    defaultForumSortDirection: undefined,
    defaultForumSortOrder: undefined,
    highlightForumAlertWords: true,
    autosavePhotos: true,
    autoCompressOversizedImages: true,
    imageGalleryView: true,
    autoPlayAnimatedImages: true,
    shareOpensSheet: false,
    seamailIncludeLfgs: true,
    seamailIncludePrivateEvents: true,
    enablePendingContent: true,
  },
  markReadCancelPush: true,
  enableExperiments: false,
  forceShowTimezoneWarning: false,
  silenceTimezoneWarnings: false,
  dismissWelcomeAboard: false,
  acknowledgedDiningDisclaimer: false,
  keepRunningAfterCruise: false,
  // logLevel: __DEV__ ? LogLevel.DEBUG : LogLevel.WARN,
  logLevel: LogLevel.DEBUG,
};

/**
 * The notification settings a new account starts from. Every type is on by default except
 * deprecated ones. Returns a fresh object each call so no two accounts share one.
 */
export const defaultAccountNotifications = (): AccountNotifications => ({
  pushNotifications: Object.fromEntries(
    Object.entries(NotificationTypeData.specs).map(([type, spec]) => [type, !spec.deprecated]),
  ) as PushNotificationConfig,
  backgroundNotifications: true,
});

/**
 * Apply a patch to a config without mutating either, merging the nested groups one level deep.
 * The patch is applied to whatever `config` is current, so a caller cannot write back a field it
 * did not name.
 */
export const applyAppConfigPatch = (config: AppConfig, patch: AppConfigPatch): AppConfig => ({
  ...config,
  ...patch,
  schedule: {...config.schedule, ...patch.schedule},
  apiClientConfig: {...config.apiClientConfig, ...patch.apiClientConfig},
  accessibility: {...config.accessibility, ...patch.accessibility},
  userPreferences: {...config.userPreferences, ...patch.userPreferences},
});

/**
 * The Today settings a new account starts from: every card shown. Fresh object each call.
 */
export const defaultAccountToday = (): AccountToday => ({hidden: {}, snoozedUntil: {}});

/**
 * Apply a patch to an account's Today settings without mutating either.
 */
export const applyAccountTodayPatch = (today: AccountToday, patch: AccountTodayPatch): AccountToday => ({
  hidden: {...today.hidden, ...patch.hidden},
  snoozedUntil: {...today.snoozedUntil, ...patch.snoozedUntil} as AccountToday['snoozedUntil'],
});

/**
 * Fill in Today settings that a stored account lacks (an account saved before they existed). Only known fields are
 * copied, so stale ones such as the removed `dismissedAnnouncements` are dropped.
 */
export const reviveAccountToday = (raw?: Partial<AccountToday>): AccountToday =>
  applyAccountTodayPatch(defaultAccountToday(), raw ?? {});

/**
 * Whether a Today card should show: not hidden for good and not snoozed past `now`.
 */
export const isTodayCardVisible = (today: AccountToday, card: TodayCardKey, now: number): boolean =>
  !today.hidden[card] && !(now < (today.snoozedUntil[card] ?? 0));

/**
 * Apply a patch to an account's notification settings without mutating either.
 */
export const applyAccountNotificationsPatch = (
  notifications: AccountNotifications,
  patch: AccountNotificationsPatch,
): AccountNotifications => ({
  ...notifications,
  ...patch,
  pushNotifications: {...notifications.pushNotifications, ...patch.pushNotifications},
});

/**
 * Fill in notification settings that a stored account lacks (a push type added by a later release).
 */
export const reviveAccountNotifications = (raw?: Partial<AccountNotifications>): AccountNotifications =>
  applyAccountNotificationsPatch(defaultAccountNotifications(), raw ?? {});

/**
 * Fill in config fields that a stored APP_CONFIG_V4 lacks, such as one added by a later release.
 */
export const reviveAppConfig = (raw: Partial<AppConfig>): AppConfig => applyAppConfigPatch(defaultAppConfig, raw);

/**
 * Returns the device-wide settings: APP_CONFIG_V4 if present, else the defaults.
 */
export const getAppConfig = async (): Promise<AppConfig> => {
  const raw = await AsyncStorage.getItem(StorageKeys.APP_CONFIG);
  if (raw) {
    return reviveAppConfig(JSON.parse(raw) as Partial<AppConfig>);
  }
  return defaultAppConfig;
};

/**
 * Persist the device-wide settings (APP_CONFIG_V4).
 */
export const saveAppConfig = async (config: AppConfig): Promise<void> => {
  await AsyncStorage.setItem(StorageKeys.APP_CONFIG, JSON.stringify(config));
};
