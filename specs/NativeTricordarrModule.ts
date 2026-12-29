import {type TurboModule, TurboModuleRegistry} from 'react-native';
import type {EventEmitter} from 'react-native/Libraries/Types/CodegenTypes';

export interface Spec extends TurboModule {
  blurTextInImage(inputFilePath: string, callback: (newPath: string) => void): void;
  setAppConfig(appConfigJson: string): void;
  getBackgroundPushManagerStatus(): Promise<{
    isActive?: boolean;
    isEnabled?: boolean;
    matchSSIDs: string[];
    providerConfiguration?: string;
  }>;
  getForegroundPushProviderStatus(): Promise<{
    lastPing?: string;
    isActive?: boolean;
    socketPingInterval?: number;
  }>;
  /**
   * Per-account state of the background notification socket. Native is the source of truth, so
   * JS pulls this on start/foreground; the events below are only for live updates.
   * `state` is one of Connecting, Open, Closed, Revoked, Stopped on Android, and Connecting, Open,
   * Closed on iOS.
   * `failedCount` and `startedAt` are Android-only today. Timestamps are epoch milliseconds.
   */
  getWebsocketStatus(): Promise<
    Array<{
      accountID: string;
      state?: string;
      lastHealthcheckAt?: number;
      lastHealthcheckSuccess?: boolean;
      failedCount?: number;
      startedAt?: number;
      lastError?: string;
      lastErrorAt?: number;
    }>
  >;
  /**
   * Replaces the full list of accounts the background service connects for. `accountsJson` is a
   * JSON array of `{accountID, userID, username, serverUrl, urlPrefix, token, enabled, prefs,
   * wifiNetworkNames, autoStartUntil?}` where `autoStartUntil` is epoch ms after which Android does not
   * restart the worker on boot or app update (absent: no limit), and `prefs` is `{pushNotifications: {[type]: boolean},
   * muteNotificationsUntil?: epochMs}`. On iOS an empty list also turns the providers off.
   * `accountID` is the JS `Account.accountID`, an opaque key native never parses. The list is every
   * account that should have a socket (the active one plus those opted in to background
   * notifications), so call it on sign-in/out/switch/prefs change.
   */
  syncPushAccounts(accountsJson: string): void;
  setPushAccountEnabled(accountID: string, enabled: boolean): void;
  /** Android: start the native foreground service. iOS: no-op, syncPushAccounts starts the providers. */
  startBackgroundService(): void;
  /** Android: stop the native foreground service. iOS: no-op. */
  stopBackgroundService(): void;
  /**
   * Android: show the ongoing in-call notification and keep the process alive in a foreground
   * service. Calling it again updates the notification (e.g. mute). `startedAtMs` is epoch
   * milliseconds; the system counts the chronometer from it. `callID` and `accountID` let the
   * notification's Hang Up action end the call natively, with that account's stored token, when JS
   * is not running. iOS: no-op, CallKit presents the call.
   */
  showCallNotification(
    callID: string,
    accountID: string,
    remoteUsername: string,
    startedAtMs: number,
    isMuted: boolean,
  ): void;
  /** Android: remove the in-call notification and stop its foreground service. iOS: no-op. */
  dismissCallNotification(): void;
  /** Dismisses the displayed notification for one piece of content of an account. */
  cancelContentNotification(accountID: string, contentID: string): void;
  /** Dismisses every displayed notification of an account that belongs to a parent object, e.g. a forum. */
  cancelSecondaryNotifications(accountID: string, secondaryContentID: string): void;
  /** Android only. A raw notification socket message received by the native service. */
  readonly onNotificationSocketEvent: EventEmitter<{accountID: string; raw: string}>;
  /** Some account's background socket status changed. Read it again with getWebsocketStatus. */
  readonly onBackgroundStatusChanged: EventEmitter<void>;
  /** iOS only. The background push manager was loaded, saved or removed, or became active or inactive. */
  readonly onPushManagerChanged: EventEmitter<void>;
  /** Android only. Mark as Read was tapped on a notification and the server call succeeded. */
  readonly onMarkAsRead: EventEmitter<{accountID: string; contentID: string}>;
  /**
   * iOS only. Cmd+Return was pressed on a hardware keyboard. Android has no equivalent yet.
   */
  readonly onKeyboardSubmit: EventEmitter<void>;
  /**
   * Reads the native-side notification log (iOS only; see NotificationLog.swift). On Android the
   * native service appends to the same file JS reads, so this stays a no-op there. Returns
   * the raw JSONL contents, one entry per line, newest-last. Empty string if there is none.
   */
  getNotificationLog(): Promise<string>;
  /**
   * Clears the native-side notification log (iOS only).
   */
  clearNotificationLog(): void;
  /**
   * Android: excludes one rectangle from the system Back gesture (View.setSystemGestureExclusionRects on the
   * activity's decor view, API 29+). Values are physical pixels in the decor view's coordinates. The system honors
   * 200dp of height per edge. iOS: no-op.
   */
  setGestureExclusionRect(left: number, top: number, right: number, bottom: number): void;
  /** Android: removes the exclusion set by setGestureExclusionRect. iOS: no-op. */
  clearGestureExclusionRect(): void;
  /**
   * Removes the launch splash, which native keeps on screen until this is called or a time limit passes. Calling it
   * again does nothing. Use `hideSplash()` from src/Libraries/Splash.ts instead.
   */
  hideSplash(): void;
}

export default TurboModuleRegistry.getEnforcing<Spec>('NativeTricordarrModule');
