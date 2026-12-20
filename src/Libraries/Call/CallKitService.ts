/**
 * CallKitService - Wrapper for react-native-callkeep to integrate with iOS CallKit
 *
 * This service enables native iOS calling UI for KrakenTalk voice calls.
 * CallKit shows the native incoming call screen, handles call actions from the lock screen,
 * and logs calls to the Phone app's Recents.
 *
 * Note: This only works on iOS. Android uses the existing notification-based approach.
 */

import {Platform} from 'react-native';
import RNCallKeep from 'react-native-callkeep';
import {z} from 'zod';

import {createLogger} from '#src/Libraries/Logger';

const logger = createLogger('CallKitService');

// CallKeep configuration options. The iOS options must match IncomingCallReporter.swift, which sets
// CallKit up natively at launch; RNCallKeep then ignores the setup() call made here.
const CALLKEEP_OPTIONS = {
  ios: {
    appName: 'Tricordarr',
    supportsVideo: false,
    maximumCallsPerCallGroup: '1',
    maximumCallGroups: '1',
    includesCallsInRecents: true,
  },
  android: {
    alertTitle: 'Permissions required',
    alertDescription: 'This application needs to access your phone accounts',
    cancelButton: 'Cancel',
    okButton: 'OK',
    additionalPermissions: [] as string[],
    selfManaged: true,
  },
};

// End call reasons for reportEndCallWithUUID
export enum CallEndReason {
  Failed = 1,
  RemoteEnded = 2,
  Unanswered = 3,
  AnsweredElsewhere = 4,
  DeclinedElsewhere = 5,
  Missed = 6,
}

/**
 * An incoming call that native code reported to CallKit (`IncomingCallReporter.swift`), as carried in
 * the `payload` of RNCallKeep's `didDisplayIncomingCall` event. The fields are written by
 * `WebsocketNotifier.incomingCallNotification`.
 */
export const NativeIncomingCallSchema = z.object({
  callID: z.string(),
  callerID: z.string(),
  username: z.string(),
  displayName: z.string().optional(),
  userImage: z.string().optional(),
  accountID: z.string().optional(),
});
export type NativeIncomingCall = z.infer<typeof NativeIncomingCallSchema>;

// Event handler types
type AnswerCallHandler = (callUUID: string) => void;
type EndCallHandler = (callUUID: string) => void;
type MuteCallHandler = (muted: boolean, callUUID: string) => void;
type AudioSessionActivatedHandler = () => void;
type IncomingCallDisplayedHandler = (call: NativeIncomingCall) => void;

// Event handlers to be set by CallProvider
let onAnswerCallHandler: AnswerCallHandler | null = null;
let onEndCallHandler: EndCallHandler | null = null;
let onMuteCallHandler: MuteCallHandler | null = null;
let onAudioSessionActivatedHandler: AudioSessionActivatedHandler | null = null;
let onIncomingCallDisplayedHandler: IncomingCallDisplayedHandler | null = null;

class CallKitServiceClass {
  private initialized = false;
  private setupPromise: Promise<void> | null = null;

  /**
   * Check if CallKit is available (iOS only)
   */
  isAvailable(): boolean {
    return Platform.OS === 'ios';
  }

  /**
   * Initialize CallKeep with configuration
   * Should be called early in app lifecycle
   */
  async setup(): Promise<void> {
    if (!this.isAvailable()) {
      logger.debug('CallKit not available on this platform');
      return;
    }

    if (this.initialized) {
      logger.debug('Already initialized');
      return;
    }

    // Prevent multiple simultaneous setup calls
    if (this.setupPromise) {
      return this.setupPromise;
    }

    this.setupPromise = this.performSetup();
    return this.setupPromise;
  }

  private async performSetup(): Promise<void> {
    try {
      await RNCallKeep.setup(CALLKEEP_OPTIONS);
      this.registerEventListeners();
      this.initialized = true;
      logger.info('Setup complete');
    } catch (error) {
      logger.error('Setup failed', error);
      throw error;
    } finally {
      this.setupPromise = null;
    }
  }

  /**
   * Register listeners for CallKit events
   */
  private registerEventListeners(): void {
    // User answered call via CallKit UI
    RNCallKeep.addEventListener('answerCall', ({callUUID}) => {
      logger.debug('answerCall event', callUUID);
      onAnswerCallHandler?.(callUUID);
    });

    // User ended call via CallKit UI
    RNCallKeep.addEventListener('endCall', ({callUUID}) => {
      logger.debug('endCall event', callUUID);
      onEndCallHandler?.(callUUID);
    });

    // User toggled mute via CallKit UI
    RNCallKeep.addEventListener('didPerformSetMutedCallAction', ({muted, callUUID}) => {
      logger.debug('didPerformSetMutedCallAction', muted, callUUID);
      onMuteCallHandler?.(muted, callUUID);
    });

    // CallKit has activated the audio session - safe to start audio
    RNCallKeep.addEventListener('didActivateAudioSession', () => {
      logger.debug('Audio session activated by CallKit');
      onAudioSessionActivatedHandler?.();
    });

    // CallKit has deactivated the audio session
    RNCallKeep.addEventListener('didDeactivateAudioSession', () => {
      logger.debug('Audio session deactivated by CallKit');
    });

    // CallKit is showing an incoming call. One reported by native code carries its details in
    // the payload; one this service displayed has none and is already known to CallProvider.
    RNCallKeep.addEventListener('didDisplayIncomingCall', event => {
      logger.debug('didDisplayIncomingCall', event.callUUID, event.handle, event.localizedCallerName);
      this.handleIncomingCallDisplayed(event);
    });

    // Provider reset - can happen if system terminates the provider
    RNCallKeep.addEventListener('checkReachability', () => {
      logger.debug('checkReachability event');
    });

    // Start action received from system
    RNCallKeep.addEventListener('didReceiveStartCallAction', ({callUUID, handle, name}) => {
      logger.debug('didReceiveStartCallAction', callUUID, handle, name);
    });

    // Events that fired before these listeners existed: a call that native code reported while
    // JavaScript was still starting, and possibly its answer. Replay them in order.
    RNCallKeep.addEventListener('didLoadWithEvents', events => {
      logger.debug('didLoadWithEvents', events);
      for (const event of events ?? []) {
        // The typings narrow `data` by event name, but the bodies arrive untyped from native.
        const data: unknown = event.data;
        switch (event.name) {
          case 'RNCallKeepDidDisplayIncomingCall':
            this.handleIncomingCallDisplayed(data as {error?: string; payload?: unknown});
            break;
          case 'RNCallKeepPerformAnswerCallAction':
            onAnswerCallHandler?.((data as {callUUID: string}).callUUID);
            break;
          case 'RNCallKeepPerformEndCallAction':
            onEndCallHandler?.((data as {callUUID: string}).callUUID);
            break;
          case 'RNCallKeepDidActivateAudioSession':
            onAudioSessionActivatedHandler?.();
            break;
        }
      }
    });
  }

  /**
   * Hands a call that native code reported to CallKit over to CallProvider. Ignores a display that
   * failed (CallKit refuses a call ID it already has) and one with no native payload.
   */
  private handleIncomingCallDisplayed(event: {error?: string; payload?: unknown}): void {
    if (event.error || !event.payload || typeof event.payload !== 'object') {
      return;
    }
    const result = NativeIncomingCallSchema.safeParse(event.payload);
    if (!result.success) {
      logger.error('Incoming call payload failed validation', result.error.message);
      return;
    }
    onIncomingCallDisplayedHandler?.(result.data);
  }

  /**
   * Set event handlers for CallKit actions
   * Should be called by CallProvider to connect CallKit events to app state
   */
  setEventHandlers(handlers: {
    onAnswerCall?: AnswerCallHandler;
    onEndCall?: EndCallHandler;
    onMuteCall?: MuteCallHandler;
    onAudioSessionActivated?: AudioSessionActivatedHandler;
    onIncomingCallDisplayed?: IncomingCallDisplayedHandler;
  }): void {
    onAnswerCallHandler = handlers.onAnswerCall ?? null;
    onEndCallHandler = handlers.onEndCall ?? null;
    onMuteCallHandler = handlers.onMuteCall ?? null;
    onAudioSessionActivatedHandler = handlers.onAudioSessionActivated ?? null;
    onIncomingCallDisplayedHandler = handlers.onIncomingCallDisplayed ?? null;
  }

  /**
   * Clear all event handlers
   */
  clearEventHandlers(): void {
    onAnswerCallHandler = null;
    onEndCallHandler = null;
    onMuteCallHandler = null;
    onAudioSessionActivatedHandler = null;
    onIncomingCallDisplayedHandler = null;
  }

  /**
   * Display incoming call via native CallKit UI
   * This shows the full-screen incoming call interface on iOS
   *
   * @param callUUID - Unique identifier for the call (should match app's callID)
   * @param callerName - Display name of the caller
   * @param handle - Unique handle for the caller (e.g., userID)
   */
  async displayIncomingCall(callUUID: string, callerName: string, handle: string): Promise<void> {
    if (!this.isAvailable()) return;

    // Ensure setup has completed before displaying incoming call
    if (!this.initialized) {
      logger.debug('displayIncomingCall: Setup not complete, waiting');
      await this.setup();
    }

    logger.info('Displaying incoming call', callUUID, callerName);
    RNCallKeep.displayIncomingCall(
      callUUID,
      handle,
      callerName,
      'generic', // handleType: 'generic' | 'number' | 'email'
      false, // hasVideo
    );
  }

  /**
   * Start an outgoing call via CallKit
   * This shows the calling UI and registers the call with the system
   *
   * IMPORTANT: After calling startCall(), CallKit fires didReceiveStartCallAction
   * and expects us to call setCurrentCallActive() quickly. If we don't, CallKit
   * will automatically end the call. We call setCurrentCallActive immediately
   * to prevent this auto-end behavior.
   *
   * @param callUUID - Unique identifier for the call
   * @param calleeName - Display name of the person being called
   * @param handle - Unique handle for the callee (e.g., userID)
   */
  async startOutgoingCall(callUUID: string, calleeName: string, handle: string): Promise<void> {
    if (!this.isAvailable()) {
      logger.debug('startOutgoingCall: Not available (not iOS)');
      return;
    }

    // Ensure setup has completed before starting call
    if (!this.initialized) {
      logger.debug('startOutgoingCall: Setup not complete, waiting');
      await this.setup();
    }

    logger.info('Starting outgoing call', callUUID, calleeName, 'handle:', handle, 'initialized:', this.initialized);
    try {
      RNCallKeep.startCall(callUUID, handle, calleeName, 'generic', false);
      logger.debug('startCall succeeded');

      // Immediately mark the call as active to prevent CallKit from auto-ending
      // This acknowledges the didReceiveStartCallAction that CallKit will fire
      RNCallKeep.setCurrentCallActive(callUUID);
      logger.debug('setCurrentCallActive called to prevent auto-end');
    } catch (error) {
      logger.error('startCall failed', error);
    }
  }

  /**
   * Report that a call has connected (either incoming was answered or outgoing was accepted)
   * This updates the CallKit UI to show the connected state with timer
   *
   * @param callUUID - The call that connected
   */
  reportCallConnected(callUUID: string): void {
    if (!this.isAvailable()) return;

    logger.info('Reporting call connected', callUUID);
    RNCallKeep.setCurrentCallActive(callUUID);
  }

  /**
   * End a call and update CallKit
   * This dismisses the CallKit UI
   *
   * @param callUUID - The call to end
   */
  endCall(callUUID: string): void {
    if (!this.isAvailable()) return;

    logger.info('Ending call', callUUID);
    RNCallKeep.endCall(callUUID);
  }

  /**
   * End all active calls
   */
  endAllCalls(): void {
    if (!this.isAvailable()) return;

    logger.info('Ending all calls');
    RNCallKeep.endAllCalls();
  }

  /**
   * Set mute state for a call
   * This syncs the mute button state in CallKit UI
   *
   * @param callUUID - The call to mute/unmute
   * @param muted - Whether the call should be muted
   */
  setMuted(callUUID: string, muted: boolean): void {
    if (!this.isAvailable()) return;

    logger.debug('Setting muted', muted, callUUID);
    RNCallKeep.setMutedCall(callUUID, muted);
  }

  /**
   * Report that a call ended with a specific reason
   * This is used for proper call logging in Recents
   *
   * @param callUUID - The call that ended
   * @param reason - The reason the call ended (see CallEndReason enum)
   */
  reportEndCallWithReason(callUUID: string, reason: CallEndReason): void {
    if (!this.isAvailable()) return;

    logger.info('Reporting call ended', callUUID, 'reason:', reason);
    RNCallKeep.reportEndCallWithUUID(callUUID, reason);
  }

  /**
   * Update the caller info for an existing call
   * Can be used if caller name becomes available after initial display
   *
   * @param callUUID - The call to update
   * @param localizedCallerName - Updated caller name
   */
  updateDisplay(callUUID: string, localizedCallerName: string, handle: string): void {
    if (!this.isAvailable()) return;

    logger.debug('Updating display', callUUID, localizedCallerName);
    RNCallKeep.updateDisplay(callUUID, localizedCallerName, handle);
  }

  /**
   * Whether CallKit still has this call. False once it has ended, including when native code ended
   * it (ring timeout, answered elsewhere) without JavaScript hearing about it.
   */
  async hasCall(callUUID: string): Promise<boolean> {
    if (!this.isAvailable()) return false;

    const calls = (await RNCallKeep.getCalls()) ?? [];
    return calls.some(call => call.callUUID.toLowerCase() === callUUID.toLowerCase() && !call.hasEnded);
  }

  /**
   * Check if there are any active calls in CallKit
   */
  async hasActiveCall(): Promise<boolean> {
    if (!this.isAvailable()) return false;

    try {
      const calls = await RNCallKeep.getCalls();
      return Boolean(calls && calls.length > 0);
    } catch (error) {
      logger.error('Error checking active calls', error);
      return false;
    }
  }
}

// Export singleton instance
export const CallKitService = new CallKitServiceClass();
