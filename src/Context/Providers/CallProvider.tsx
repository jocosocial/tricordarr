import {useAppState} from '@react-native-community/hooks';
import React, {type PropsWithChildren, useCallback, useEffect, useReducer, useRef, useState} from 'react';
import {Platform} from 'react-native';
import {RESULTS} from 'react-native-permissions';
import type ReconnectingWebSocket from 'reconnecting-websocket';
import {v4 as uuidv4} from 'uuid';

import {CallContext, CallState, type ReceiveCallOptions} from '#src/Context/Contexts/CallContext';
import {usePermissions} from '#src/Context/Contexts/PermissionsContext';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {AppPaths} from '#src/Libraries/AppPaths';
import {decodeAudioPacket, encodeAudioPacket} from '#src/Libraries/Audio/AudioCodec';
import {AudioJitterBuffer} from '#src/Libraries/Audio/AudioJitterBuffer';
import {NativeAudioEngine} from '#src/Libraries/Audio/NativeAudioEngine';
import {
  dismissCallForegroundNotification,
  showCallForegroundNotification,
} from '#src/Libraries/Call/CallForegroundService';
import {CallEndReason, CallKitService} from '#src/Libraries/Call/CallKitService';
import {createLogger} from '#src/Libraries/Logger';
import {buildPhoneCallWebSocket} from '#src/Libraries/Network/Websockets';
import {openPath} from '#src/Libraries/OpenPath';
import {isIOS} from '#src/Libraries/Platform/Detection';
import {usePhoneCallAnswerMutation, usePhoneCallDeclineMutation} from '#src/Queries/PhoneCall/PhoneCallMutations';
import {CallActions, callReducer, initialCallState} from '#src/Reducers/Call/CallReducer';
import type {UserHeader} from '#src/Structs/ControllerStructs';

const logger = createLogger('CallProvider.tsx');

/** How long an outgoing call waits to connect before it is given up as unanswered. */
const OUTGOING_CALL_TIMEOUT_MS = 60 * 1000;

export const CallProvider = ({children}: PropsWithChildren) => {
  const [state, dispatch] = useReducer(callReducer, initialCallState);
  const durationIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const audioEngineRef = useRef<NativeAudioEngine | null>(null);
  const jitterBufferRef = useRef<AudioJitterBuffer | null>(null);
  const playbackIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const callStateRef = useRef<CallState>(state.state);
  const speakerStateRef = useRef<boolean>(state.isSpeakerOn);
  const callKitInitializedRef = useRef<boolean>(false);
  // Track current call ID for CallKit handlers (avoids stale closure issues)
  const currentCallIDRef = useRef<string | undefined>(undefined);
  // Track if user answered via CallKit UI to prevent double-answering
  const answeredViaCallKitRef = useRef<boolean>(false);
  // Track if current call uses CallKit (only incoming calls use CallKit)
  const callUsesCallKitRef = useRef<boolean>(false);
  // Track CallKit audio-session state to avoid starting call audio before iOS is ready.
  const callKitAudioSessionActiveRef = useRef<boolean>(false);
  const pendingAudioStartSocketRef = useRef<ReconnectingWebSocket | null>(null);
  // The last incoming call taken on. On iOS the same call can arrive twice, from this app's socket
  // and from native code that reported it to CallKit; the second arrival is dropped.
  const lastReceivedCallRef = useRef<{callID: string; at: number} | undefined>(undefined);
  // The account a natively reported call is for, when the report says. Undefined for a call from
  // this app's own socket, which only ever carries the current account's calls.
  const callAccountIDRef = useRef<string | undefined>(undefined);
  // A CallKit answer that arrived before this provider had the call in the ringing state: the app
  // was launched in the background for the call, and the user answered while JavaScript started.
  const pendingCallKitAnswerRef = useRef<string | undefined>(undefined);
  // Track mute state for CallKit handler (avoids stale closure issues)
  const isMutedRef = useRef<boolean>(false);
  // Track if mute change originated from CallKit to prevent feedback loop
  const muteChangeFromCallKitRef = useRef<boolean>(false);
  // Track phone socket via ref so endCall can access it without depending on
  // the full state object. Without this, endCall would recreate every second
  // (due to duration timer updating state), cascading through CallContext
  // consumers and thrashing the NotificationDataListener WebSocket handler.
  const phoneSocketRef = useRef<ReconnectingWebSocket | null>(null);
  // Re-entrancy guards for the call controls. A second tap while a native mute or route change is
  // still being applied started a second reconfiguration on top of the first, which is how a
  // speaker toggle dropped the audio stream (#433). The refs guard; the state disables the buttons.
  const muteChangeInFlightRef = useRef<boolean>(false);
  const speakerChangeInFlightRef = useRef<boolean>(false);
  const [isMutePending, setMutePending] = useState(false);
  const [isSpeakerPending, setSpeakerPending] = useState(false);
  const {setSnackbarPayload} = useSnackbar();
  const {requestMicrophonePermission} = usePermissions();
  const {currentAccount} = useSession();
  const currentAccountID = currentAccount?.accountID;
  const appState = useAppState();

  // Keep refs in sync with state
  useEffect(() => {
    callStateRef.current = state.state;
  }, [state.state]);

  useEffect(() => {
    speakerStateRef.current = state.isSpeakerOn;
  }, [state.isSpeakerOn]);

  useEffect(() => {
    isMutedRef.current = state.isMuted;
  }, [state.isMuted]);

  // Keep currentCallIDRef in sync with state (for CallKit handlers)
  useEffect(() => {
    currentCallIDRef.current = state.currentCall?.callID;
    logger.debug('[CallProvider] currentCallIDRef updated to:', currentCallIDRef.current);
  }, [state.currentCall?.callID]);

  useEffect(() => {
    phoneSocketRef.current = state.currentCall?.phoneSocket ?? null;
  }, [state.currentCall?.phoneSocket]);

  // Initialize CallKit on iOS
  useEffect(() => {
    if (Platform.OS !== 'ios' || callKitInitializedRef.current) {
      return;
    }

    const setupCallKit = async () => {
      try {
        await CallKitService.setup();
        callKitInitializedRef.current = true;
        logger.debug('[CallProvider] CallKit initialized');
      } catch (error) {
        logger.error('[CallProvider] Failed to initialize CallKit:', error);
      }
    };

    void setupCallKit();

    // Cleanup on unmount
    return () => {
      CallKitService.clearEventHandlers();
    };
  }, []);

  const answerMutation = usePhoneCallAnswerMutation();
  const declineMutation = usePhoneCallDeclineMutation();

  // Start audio engine and wire up audio streaming
  const startAudioStreaming = useCallback(
    async (phoneSocket: ReconnectingWebSocket) => {
      try {
        // Check if native audio engine is available
        if (!NativeAudioEngine.isAvailable()) {
          logger.error(
            '[CallProvider] Native AudioEngine module not available. Call will continue but audio will not work.',
          );
          setSnackbarPayload({
            message: 'Audio engine not available. Please rebuild the app to enable voice calls.',
            messageType: 'error',
          });
          return;
        }

        // Note: We don't check state here because this function is called immediately after
        // dispatching CONNECT, and React state updates are asynchronous. The state will be
        // ACTIVE by the time audio actually starts streaming.

        // Initialize audio engine
        if (!audioEngineRef.current) {
          audioEngineRef.current = new NativeAudioEngine();
        }

        // Initialize jitter buffer
        if (!jitterBufferRef.current) {
          jitterBufferRef.current = new AudioJitterBuffer();
        }

        const audioEngine = audioEngineRef.current;
        const jitterBuffer = jitterBufferRef.current;

        // Set up microphone data listener - send to WebSocket
        audioEngine.setAudioDataListener(event => {
          try {
            // Only send if socket is open and call is active
            if (phoneSocket.readyState !== WebSocket.OPEN) {
              logger.warn('[CallProvider] Cannot send audio packet - socket not open, state:', phoneSocket.readyState);
              return;
            }

            // Check call state before sending (use ref to avoid stale closure)
            if (callStateRef.current !== CallState.ACTIVE) {
              // Call is no longer active, stop sending audio
              return;
            }

            const samples = new Int16Array(event.samples);
            if (samples.length === 0) {
              // Skip empty audio packets
              return;
            }

            const packet = encodeAudioPacket(samples);
            if (!packet || packet.byteLength === 0) {
              logger.warn('[CallProvider] Encoded audio packet is empty');
              return;
            }

            // Validate packet size (should be at least 4 bytes for frame count + at least some audio data)
            if (packet.byteLength < 4) {
              logger.warn('[CallProvider] Audio packet too small:', packet.byteLength);
              return;
            }

            // Double-check socket is still open before sending
            if (phoneSocket.readyState === WebSocket.OPEN) {
              try {
                phoneSocket.send(packet);
              } catch (sendError) {
                logger.error('[CallProvider] Error sending audio packet:', sendError);
              }
            } else {
              logger.warn('[CallProvider] Socket closed while preparing audio packet, state:', phoneSocket.readyState);
            }
          } catch (error) {
            logger.error('[CallProvider] Failed to send audio packet:', error);
          }
        });

        // Start audio engine
        await audioEngine.start();
        logger.debug('[CallProvider] Audio engine started');

        // Set initial speaker state to match the current state
        // This ensures the native audio session matches the React state
        // Use ref to get the current speaker state (state updates are async)
        try {
          await audioEngine.setSpeakerOn(speakerStateRef.current);
          logger.debug('[CallProvider] Set initial speaker state:', speakerStateRef.current);
        } catch (error) {
          logger.error('[CallProvider] Failed to set initial speaker state:', error);
        }

        // Start playback loop. The jitter buffer decides when each packet is due.
        playbackIntervalRef.current = setInterval(() => {
          const samples = jitterBuffer.dequeue();
          if (samples && samples.length > 0) {
            audioEngine.playAudio(Array.from(samples));
          }
        }, 20);

        logger.debug('[CallProvider] Audio streaming started');
      } catch (error) {
        logger.error('[CallProvider] Failed to start audio streaming:', error);
      }
    },
    [setSnackbarPayload],
  );

  const startAudioWhenReady = useCallback(
    (phoneSocket: ReconnectingWebSocket) => {
      // For incoming CallKit calls, defer start until iOS owns an active call audio session.
      // This avoids us forcing early audio-session activation that can pause external playback.
      if (Platform.OS === 'ios' && callUsesCallKitRef.current && !callKitAudioSessionActiveRef.current) {
        pendingAudioStartSocketRef.current = phoneSocket;
        logger.debug('[CallProvider] Deferring audio start until CallKit audio session activates');
        return;
      }

      pendingAudioStartSocketRef.current = null;
      void startAudioStreaming(phoneSocket);
    },
    [startAudioStreaming],
  );

  // Stop audio engine and cleanup
  const stopAudioStreaming = useCallback(async () => {
    try {
      // Stop playback loop
      if (playbackIntervalRef.current) {
        clearInterval(playbackIntervalRef.current);
        playbackIntervalRef.current = null;
      }

      // Clear jitter buffer
      if (jitterBufferRef.current) {
        jitterBufferRef.current.clear();
      }

      // Stop and cleanup audio engine
      if (audioEngineRef.current) {
        audioEngineRef.current.removeAudioDataListener();
        await audioEngineRef.current.stop();
      }

      logger.debug('[CallProvider] Audio streaming stopped');
    } catch (error) {
      logger.error('[CallProvider] Failed to stop audio streaming:', error);
    }
  }, []);

  /**
   * Asks for the microphone if it isn't granted yet. Calls need it for capture and for the Android
   * microphone foreground service, so a call is never placed or answered without it. Tells the user
   * when it was refused.
   */
  const ensureMicrophonePermission = useCallback(async () => {
    const status = await requestMicrophonePermission();
    if (status === RESULTS.GRANTED) {
      return true;
    }
    logger.warn('[CallProvider] Microphone permission not granted:', status);
    setSnackbarPayload({
      message:
        status === RESULTS.BLOCKED
          ? 'Calls need microphone access. Enable it for this app in your device settings.'
          : 'Calls need microphone access. Allow it to place or answer a call.',
      messageType: 'error',
    });
    return false;
  }, [requestMicrophonePermission, setSnackbarPayload]);

  /**
   * Places a call to the user. Resolves false, without starting anything, when the microphone
   * permission is refused.
   */
  const initiateCall = useCallback(
    async (userHeader: UserHeader): Promise<boolean> => {
      if (!(await ensureMicrophonePermission())) {
        return false;
      }
      const callID = uuidv4();
      logger.debug('[CallProvider] initiateCall() starting - callID:', callID, 'callee:', userHeader.username);

      // Mark this call as NOT using CallKit (outgoing calls don't use CallKit)
      // Only incoming calls use CallKit for the native UI
      callUsesCallKitRef.current = false;
      callKitAudioSessionActiveRef.current = false;
      pendingAudioStartSocketRef.current = null;

      logger.debug('[CallProvider] initiateCall() dispatching INITIATE action');
      dispatch({
        type: CallActions.INITIATE,
        payload: {
          callID,
          remoteUser: userHeader,
        },
      });

      try {
        logger.debug('[CallProvider] initiateCall() building WebSocket');
        const ws = await buildPhoneCallWebSocket(callID, userHeader.userID);
        logger.debug('[CallProvider] initiateCall() WebSocket built successfully');
        logger.debug('[CallProvider] WebSocket created, readyState:', ws.readyState);
        const socketOpenedRef = {current: false};
        const socketCreatedTime = Date.now();

        ws.addEventListener('open', () => {
          socketOpenedRef.current = true;
          logger.debug('[CallProvider] Phone call socket opened for caller', {
            readyState: ws.readyState,
            url: ws.url,
          });
          dispatch({type: CallActions.SET_SOCKET, payload: ws});

          // NOTE: We intentionally do NOT use CallKit for outgoing calls.
          // CallKit has issues with outgoing calls where it auto-ends the call
          // after didReceiveStartCallAction regardless of setCurrentCallActive.
          // CallKit is most valuable for incoming calls (lock screen UI), so we
          // only use it there. Outgoing calls use our own in-app UI.
        });

        ws.addEventListener('message', event => {
          if (event.data instanceof ArrayBuffer) {
            // Server sends PhoneSocketStartData as binary, so try to parse as JSON first
            // Audio packets start with UInt32 frame count, so they're at least 4 bytes
            // JSON messages will be smaller and parseable as text
            const buffer = event.data;

            // Helper to convert ArrayBuffer to string (React Native compatible)
            const bufferToString = (buf: ArrayBuffer): string => {
              const bytes = new Uint8Array(buf);
              let str = '';
              for (let i = 0; i < bytes.length; i++) {
                str += String.fromCharCode(bytes[i]);
              }
              return str;
            };

            try {
              // Try to decode as UTF-8 text (for JSON messages like PhoneSocketStartData)
              const text = bufferToString(buffer);
              const data = JSON.parse(text);
              logger.debug('[CallProvider] Received binary control message:', data);
              if (data.phonecallStartTime) {
                logger.debug('[CallProvider] Call connected, starting audio');
                dispatch({type: CallActions.CONNECT});
                // Start audio streaming when call connects
                startAudioWhenReady(ws);
                return;
              }
            } catch (jsonError) {
              // Not JSON, try to decode as audio packet
              // Audio packets are typically much larger (at least 4 bytes for frame count + audio data)
              // If it's a small buffer, it might be a different message type
              if (buffer.byteLength < 100) {
                logger.warn('[CallProvider] Small ArrayBuffer message that failed JSON parse:', {
                  bufferSize: buffer.byteLength,
                  jsonError,
                });
              }
              try {
                const samples = decodeAudioPacket(buffer);
                if (jitterBufferRef.current) {
                  jitterBufferRef.current.enqueue(samples);
                }
              } catch (audioError) {
                logger.error('[CallProvider] Failed to decode message as JSON or audio:', {
                  bufferSize: buffer.byteLength,
                  jsonError: jsonError instanceof Error ? jsonError.message : jsonError,
                  audioError: audioError instanceof Error ? audioError.message : audioError,
                });
              }
            }
          } else {
            // Handle other types (string, Blob, object, etc.)
            logger.debug('[CallProvider] Received message of type:', typeof event.data, 'value:', event.data);

            // First check if it's already a parsed object with phonecallStartTime
            if (
              typeof event.data === 'object' &&
              event.data !== null &&
              !(event.data instanceof ArrayBuffer) &&
              'phonecallStartTime' in event.data
            ) {
              logger.debug('[CallProvider] Call connected, starting audio (from object)');
              dispatch({type: CallActions.CONNECT});
              startAudioWhenReady(ws);
              return;
            }

            // Try to get the data as a string
            let textData: string | null = null;
            if (typeof event.data === 'string') {
              textData = event.data;
            } else if (
              event.data instanceof Blob ||
              (typeof event.data === 'object' && event.data !== null && '_data' in event.data)
            ) {
              // Handle Blob (including React Native Blob format with _data property)
              // React Native Blobs may not have standard methods, so we need to handle them differently
              const blob = event.data;

              // For React Native Blobs, try to use the data property directly if available
              if (typeof blob === 'object' && blob !== null && 'data' in blob && typeof blob.data === 'object') {
                // React Native Blob might have data accessible directly
                try {
                  // Try to access the underlying data
                  const blobData = (blob as any).data;
                  if (blobData && typeof blobData === 'string') {
                    const data = JSON.parse(blobData);
                    if (data.phonecallStartTime) {
                      logger.debug('[CallProvider] Call connected, starting audio (from Blob.data)');
                      dispatch({type: CallActions.CONNECT});
                      startAudioWhenReady(ws);
                      return;
                    }
                  }
                } catch (e) {
                  logger.warn('[CallProvider] Failed to access Blob.data directly', e);
                }
              }

              // Try standard Blob methods if available
              if ('text' in blob && typeof blob.text === 'function') {
                blob
                  .text()
                  .then((text: string) => {
                    logger.debug('[CallProvider] Received Blob message, decoded as text:', text.substring(0, 100));
                    try {
                      const data = JSON.parse(text);
                      if (data.phonecallStartTime) {
                        logger.debug('[CallProvider] Call connected, starting audio');
                        dispatch({type: CallActions.CONNECT});
                        startAudioWhenReady(ws);
                      }
                    } catch (e) {
                      logger.warn('[CallProvider] Failed to parse Blob message as JSON', e);
                    }
                  })
                  .catch((error: Error) => {
                    logger.warn('[CallProvider] Failed to read Blob as text', error);
                  });
              } else if ('arrayBuffer' in blob && typeof blob.arrayBuffer === 'function') {
                blob.arrayBuffer().then((buffer: ArrayBuffer) => {
                  const bufferToString = (buf: ArrayBuffer): string => {
                    const bytes = new Uint8Array(buf);
                    let str = '';
                    for (let i = 0; i < bytes.length; i++) {
                      str += String.fromCharCode(bytes[i]);
                    }
                    return str;
                  };
                  try {
                    const text = bufferToString(buffer);
                    const data = JSON.parse(text);
                    if (data.phonecallStartTime) {
                      logger.debug('[CallProvider] Call connected, starting audio');
                      dispatch({type: CallActions.CONNECT});
                      startAudioWhenReady(ws);
                    }
                  } catch (e) {
                    logger.warn('[CallProvider] Failed to parse Blob message', e);
                  }
                });
              } else {
                logger.error(
                  '[CallProvider] Blob does not support text() or arrayBuffer(), and data property not accessible',
                  event.data,
                );
              }
              return;
            } else if (typeof event.data === 'object' && event.data !== null) {
              // Try to stringify if it's an object
              try {
                textData = JSON.stringify(event.data);
              } catch (e) {
                logger.warn('[CallProvider] Could not stringify message data', e);
              }
            }

            // Try to parse as JSON if we have text data
            if (textData) {
              try {
                const data = JSON.parse(textData);
                if (data.phonecallStartTime) {
                  logger.debug('[CallProvider] Call connected, starting audio');
                  dispatch({type: CallActions.CONNECT});
                  startAudioWhenReady(ws);
                }
              } catch (e) {
                logger.warn(
                  '[CallProvider] Failed to parse socket message as JSON',
                  e,
                  'textData:',
                  textData?.substring(0, 100),
                );
              }
            } else {
              logger.warn('[CallProvider] Unhandled message type:', typeof event.data, event.data);
            }
          }
        });

        ws.addEventListener('close', event => {
          const closeInfo = {
            code: event.code,
            reason: event.reason,
            wasClean: event.wasClean,
            readyState: ws.readyState,
            socketOpened: socketOpenedRef.current,
            timeSinceCreation: Date.now() - socketCreatedTime,
          };
          logger.debug('[CallProvider] Phone call socket closed', closeInfo);

          // If socket closed before opening, or closed very quickly after opening, it's likely a rejection
          // Even if it's a "clean" close (code 1000), a server can reject during handshake with 1000
          const timeSinceCreation = Date.now() - socketCreatedTime;
          const closedBeforeOpening = !socketOpenedRef.current;
          const closedQuickly = timeSinceCreation < 5000;

          // Check for specific error codes that indicate call rejection
          // 1008 = Policy Violation (often used for auth/validation failures)
          // 1002 = Protocol Error
          // 1006 = Abnormal Closure (no close frame received)
          // 1000 = Normal Closure
          // 1001 = Going Away (can be normal, especially if socket was open and working)
          // Only treat as error if it's a clear error code, or if wasClean is false AND it closed quickly AND socket never opened
          const isClearError =
            event.code === 1002 ||
            event.code === 1006 ||
            event.code === 1008 ||
            (event.code >= 4000 && event.code < 5000);
          // Code 1000/1001 with wasClean: false that happens quickly before socket opens is likely an error
          // But if socket was open and working, code 1001 might be normal (server going away, network issue, etc.)
          const isUncleanNormalClose = !event.wasClean && (event.code === 1000 || event.code === 1001);
          const isErrorClose = isClearError || (isUncleanNormalClose && closedQuickly && !socketOpenedRef.current);
          const isLikelyRejection = closedBeforeOpening || (closedQuickly && isErrorClose);

          // Show error message if this looks like a rejection
          // Check state.currentCall before dispatch to ensure we have the call info
          const currentCall = state.currentCall;
          logger.debug(
            '[CallProvider] Close handler - isLikelyRejection:',
            isLikelyRejection,
            'currentCall:',
            !!currentCall,
            'closedBeforeOpening:',
            closedBeforeOpening,
          );

          if (isLikelyRejection && currentCall) {
            const callDuration = currentCall.startTime ? Date.now() - currentCall.startTime.getTime() : 0;

            // If call ended within 5 seconds or never started (startTime is null), it's likely a rejection
            if (!currentCall.startTime || callDuration < 5000) {
              let errorMessage = 'Call failed. ';
              if (event.reason) {
                errorMessage += event.reason;
              } else if (closedBeforeOpening) {
                errorMessage +=
                  'Connection rejected. User may not be available, may have blocked you, or may not have favorited you.';
              } else if (event.code === 1008) {
                errorMessage += 'User may not be available, may have blocked you, or may not have favorited you.';
              } else if (event.code === 1002) {
                errorMessage += 'Connection error. Please try again.';
              } else if (event.code === 1006) {
                errorMessage += 'Connection lost. Please try again.';
              } else {
                errorMessage += `Error code: ${event.code}`;
              }

              logger.error(
                '[CallProvider] Call rejected by server:',
                event.reason || `Close code: ${event.code}`,
                closeInfo,
              );
              // Show snackbar error - use setTimeout to ensure it shows after state update
              setTimeout(() => {
                setSnackbarPayload({message: errorMessage, messageType: 'error'});
              }, 100);
            }
          } else if (isLikelyRejection && !currentCall) {
            // Call was rejected but currentCall is already null - show error anyway
            let errorMessage =
              'Call failed. Connection rejected. User may not be available, may have blocked you, or may not have favorited you.';
            logger.error(
              '[CallProvider] Call rejected by server (no currentCall):',
              event.reason || `Close code: ${event.code}`,
              closeInfo,
            );
            setTimeout(() => {
              setSnackbarPayload({message: errorMessage, messageType: 'error'});
            }, 100);
          }

          void stopAudioStreaming();
          dispatch({type: CallActions.END});
        });

        ws.addEventListener('error', error => {
          // Check if socket is already closing/closed - if so, this is likely a normal close event
          // WebSocket error events can fire during normal closures in React Native
          if (ws.readyState === WebSocket.CLOSING || ws.readyState === WebSocket.CLOSED) {
            logger.debug('[CallProvider] Phone call socket error during close (expected)');
            return;
          }
          // Only log as error if socket is still open/connecting
          logger.error('[CallProvider] Phone call socket error', error);
          void stopAudioStreaming();
          dispatch({type: CallActions.END});
        });
      } catch (error) {
        logger.error('[CallProvider] Failed to initiate call', error);
        logger.debug('[CallProvider] initiateCall() dispatching END action due to error');
        pendingAudioStartSocketRef.current = null;
        dispatch({type: CallActions.END});
      }
      return true;
    },
    [ensureMicrophonePermission, startAudioWhenReady, stopAudioStreaming, setSnackbarPayload, state.currentCall],
  );

  /**
   * Takes on an incoming call and starts it ringing. A second report of the same call is ignored.
   */
  const receiveCall = useCallback((callID: string, callerUserHeader: UserHeader, options?: ReceiveCallOptions) => {
    if (lastReceivedCallRef.current?.callID.toLowerCase() === callID.toLowerCase()) {
      logger.debug('[CallProvider] Ignoring a second report of incoming call', callID);
      return;
    }
    logger.debug('[CallProvider] Receiving incoming call from', callerUserHeader.username);
    lastReceivedCallRef.current = {callID, at: Date.now()};
    callAccountIDRef.current = options?.accountID;

    const useCallKit = options?.useCallKit !== false;
    callUsesCallKitRef.current = Platform.OS === 'ios' && useCallKit;
    callKitAudioSessionActiveRef.current = false;
    pendingAudioStartSocketRef.current = null;

    dispatch({
      type: CallActions.RECEIVE,
      payload: {
        callID,
        remoteUser: callerUserHeader,
      },
    });

    // A call native code reported is already on screen.
    if (Platform.OS === 'ios' && useCallKit && !options?.alreadyDisplayed) {
      CallKitService.displayIncomingCall(callID, callerUserHeader.username, callerUserHeader.userID).catch(error => {
        logger.error('[CallProvider] CallKit displayIncomingCall failed:', error);
      });
    }
  }, []);

  /**
   * Answers the ringing call. Resolves false, leaving it ringing, when there is no call to answer or
   * the microphone permission is refused.
   */
  const answerCall = useCallback(
    async (callID: string): Promise<boolean> => {
      if (!state.currentCall) {
        logger.warn('[CallProvider] No current call to answer');
        return false;
      }
      if (!(await ensureMicrophonePermission())) {
        return false;
      }

      dispatch({type: CallActions.ANSWER, payload: {callID}});

      try {
        const ws = await buildPhoneCallWebSocket(callID);
        logger.debug('[CallProvider] WebSocket created for callee, readyState:', ws.readyState);
        const socketOpenedRef = {current: false};
        const socketCreatedTime = Date.now();

        ws.addEventListener('open', () => {
          socketOpenedRef.current = true;
          logger.debug('[CallProvider] Phone call socket opened for callee', {
            readyState: ws.readyState,
            url: ws.url,
          });
          dispatch({type: CallActions.SET_SOCKET, payload: ws});
        });

        ws.addEventListener('message', event => {
          if (event.data instanceof ArrayBuffer) {
            // Server sends PhoneSocketStartData as binary, so try to parse as JSON first
            // Audio packets start with UInt32 frame count, so they're at least 4 bytes
            // JSON messages will be smaller and parseable as text
            const buffer = event.data;

            // Helper to convert ArrayBuffer to string (React Native compatible)
            const bufferToString = (buf: ArrayBuffer): string => {
              const bytes = new Uint8Array(buf);
              let str = '';
              for (let i = 0; i < bytes.length; i++) {
                str += String.fromCharCode(bytes[i]);
              }
              return str;
            };

            try {
              // Try to decode as UTF-8 text (for JSON messages like PhoneSocketStartData)
              const text = bufferToString(buffer);
              const data = JSON.parse(text);
              logger.debug('[CallProvider] Received binary control message:', data);
              if (data.phonecallStartTime) {
                logger.debug('[CallProvider] Call connected, starting audio');
                dispatch({type: CallActions.CONNECT});
                // Start audio streaming when call connects
                startAudioWhenReady(ws);
                return;
              }
            } catch (jsonError) {
              // Not JSON, try to decode as audio packet
              // Audio packets are typically much larger (at least 4 bytes for frame count + audio data)
              // If it's a small buffer, it might be a different message type
              if (buffer.byteLength < 100) {
                logger.warn('[CallProvider] Small ArrayBuffer message that failed JSON parse:', {
                  bufferSize: buffer.byteLength,
                  jsonError,
                });
              }
              try {
                const samples = decodeAudioPacket(buffer);
                if (jitterBufferRef.current) {
                  jitterBufferRef.current.enqueue(samples);
                }
              } catch (audioError) {
                logger.error('[CallProvider] Failed to decode message as JSON or audio:', {
                  bufferSize: buffer.byteLength,
                  jsonError: jsonError instanceof Error ? jsonError.message : jsonError,
                  audioError: audioError instanceof Error ? audioError.message : audioError,
                });
              }
            }
          } else {
            // Handle other types (string, Blob, object, etc.)
            logger.debug('[CallProvider] Received message of type:', typeof event.data, 'value:', event.data);

            // First check if it's already a parsed object with phonecallStartTime
            if (
              typeof event.data === 'object' &&
              event.data !== null &&
              !(event.data instanceof ArrayBuffer) &&
              'phonecallStartTime' in event.data
            ) {
              logger.debug('[CallProvider] Call connected, starting audio (from object)');
              dispatch({type: CallActions.CONNECT});
              startAudioWhenReady(ws);
              return;
            }

            // Try to get the data as a string
            let textData: string | null = null;
            if (typeof event.data === 'string') {
              textData = event.data;
            } else if (
              event.data instanceof Blob ||
              (typeof event.data === 'object' && event.data !== null && '_data' in event.data)
            ) {
              // Handle Blob (including React Native Blob format with _data property)
              // React Native Blobs may not have standard methods, so we need to handle them differently
              const blob = event.data;

              // For React Native Blobs, try to use the data property directly if available
              if (typeof blob === 'object' && blob !== null && 'data' in blob && typeof blob.data === 'object') {
                // React Native Blob might have data accessible directly
                try {
                  // Try to access the underlying data
                  const blobData = (blob as any).data;
                  if (blobData && typeof blobData === 'string') {
                    const data = JSON.parse(blobData);
                    if (data.phonecallStartTime) {
                      logger.debug('[CallProvider] Call connected, starting audio (from Blob.data)');
                      dispatch({type: CallActions.CONNECT});
                      startAudioWhenReady(ws);
                      return;
                    }
                  }
                } catch (e) {
                  logger.warn('[CallProvider] Failed to access Blob.data directly', e);
                }
              }

              // Try standard Blob methods if available
              if ('text' in blob && typeof blob.text === 'function') {
                blob
                  .text()
                  .then((text: string) => {
                    logger.debug('[CallProvider] Received Blob message, decoded as text:', text.substring(0, 100));
                    try {
                      const data = JSON.parse(text);
                      if (data.phonecallStartTime) {
                        logger.debug('[CallProvider] Call connected, starting audio');
                        dispatch({type: CallActions.CONNECT});
                        startAudioWhenReady(ws);
                      }
                    } catch (e) {
                      logger.warn('[CallProvider] Failed to parse Blob message as JSON', e);
                    }
                  })
                  .catch((error: Error) => {
                    logger.warn('[CallProvider] Failed to read Blob as text', error);
                  });
              } else if ('arrayBuffer' in blob && typeof blob.arrayBuffer === 'function') {
                blob.arrayBuffer().then((buffer: ArrayBuffer) => {
                  const bufferToString = (buf: ArrayBuffer): string => {
                    const bytes = new Uint8Array(buf);
                    let str = '';
                    for (let i = 0; i < bytes.length; i++) {
                      str += String.fromCharCode(bytes[i]);
                    }
                    return str;
                  };
                  try {
                    const text = bufferToString(buffer);
                    const data = JSON.parse(text);
                    if (data.phonecallStartTime) {
                      logger.debug('[CallProvider] Call connected, starting audio');
                      dispatch({type: CallActions.CONNECT});
                      startAudioWhenReady(ws);
                    }
                  } catch (e) {
                    logger.warn('[CallProvider] Failed to parse Blob message', e);
                  }
                });
              } else {
                logger.error(
                  '[CallProvider] Blob does not support text() or arrayBuffer(), and data property not accessible',
                  event.data,
                );
              }
              return;
            } else if (typeof event.data === 'object' && event.data !== null) {
              // Try to stringify if it's an object
              try {
                textData = JSON.stringify(event.data);
              } catch (e) {
                logger.warn('[CallProvider] Could not stringify message data', e);
              }
            }

            // Try to parse as JSON if we have text data
            if (textData) {
              try {
                const data = JSON.parse(textData);
                if (data.phonecallStartTime) {
                  logger.debug('[CallProvider] Call connected, starting audio');
                  dispatch({type: CallActions.CONNECT});
                  startAudioWhenReady(ws);
                }
              } catch (e) {
                logger.warn(
                  '[CallProvider] Failed to parse socket message as JSON',
                  e,
                  'textData:',
                  textData?.substring(0, 100),
                );
              }
            } else {
              logger.warn('[CallProvider] Unhandled message type:', typeof event.data, event.data);
            }
          }
        });

        ws.addEventListener('close', event => {
          const closeInfo = {
            code: event.code,
            reason: event.reason,
            wasClean: event.wasClean,
            readyState: ws.readyState,
            socketOpened: socketOpenedRef.current,
            timeSinceCreation: Date.now() - socketCreatedTime,
          };
          logger.debug('[CallProvider] Phone call socket closed', closeInfo);

          // If socket closed before opening, or closed very quickly after opening, it's likely a rejection
          // Even if it's a "clean" close (code 1000), a server can reject during handshake with 1000
          const timeSinceCreation = Date.now() - socketCreatedTime;
          const closedBeforeOpening = !socketOpenedRef.current;
          const closedQuickly = timeSinceCreation < 5000;

          // Check for specific error codes that indicate call rejection
          // 1008 = Policy Violation (often used for auth/validation failures)
          // 1002 = Protocol Error
          // 1006 = Abnormal Closure (no close frame received)
          // 1000 = Normal Closure
          // 1001 = Going Away (can be normal, especially if socket was open and working)
          // Only treat as error if it's a clear error code, or if wasClean is false AND it closed quickly AND socket never opened
          const isClearError =
            event.code === 1002 ||
            event.code === 1006 ||
            event.code === 1008 ||
            (event.code >= 4000 && event.code < 5000);
          // Code 1000/1001 with wasClean: false that happens quickly before socket opens is likely an error
          // But if socket was open and working, code 1001 might be normal (server going away, network issue, etc.)
          const isUncleanNormalClose = !event.wasClean && (event.code === 1000 || event.code === 1001);
          const isErrorClose = isClearError || (isUncleanNormalClose && closedQuickly && !socketOpenedRef.current);
          const isLikelyRejection = closedBeforeOpening || (closedQuickly && isErrorClose);

          // Show error message if this looks like a rejection
          // Check state.currentCall before dispatch to ensure we have the call info
          const currentCall = state.currentCall;
          logger.debug(
            '[CallProvider] Close handler - isLikelyRejection:',
            isLikelyRejection,
            'currentCall:',
            !!currentCall,
            'closedBeforeOpening:',
            closedBeforeOpening,
          );

          if (isLikelyRejection && currentCall) {
            const callDuration = currentCall.startTime ? Date.now() - currentCall.startTime.getTime() : 0;

            // If call ended within 5 seconds or never started (startTime is null), it's likely a rejection
            if (!currentCall.startTime || callDuration < 5000) {
              let errorMessage = 'Call failed. ';
              if (event.reason) {
                errorMessage += event.reason;
              } else if (closedBeforeOpening) {
                errorMessage +=
                  'Connection rejected. User may not be available, may have blocked you, or may not have favorited you.';
              } else if (event.code === 1008) {
                errorMessage += 'User may not be available, may have blocked you, or may not have favorited you.';
              } else if (event.code === 1002) {
                errorMessage += 'Connection error. Please try again.';
              } else if (event.code === 1006) {
                errorMessage += 'Connection lost. Please try again.';
              } else {
                errorMessage += `Error code: ${event.code}`;
              }

              logger.error(
                '[CallProvider] Call rejected by server:',
                event.reason || `Close code: ${event.code}`,
                closeInfo,
              );
              // Show snackbar error - use setTimeout to ensure it shows after state update
              setTimeout(() => {
                setSnackbarPayload({message: errorMessage, messageType: 'error'});
              }, 100);
            }
          } else if (isLikelyRejection && !currentCall) {
            // Call was rejected but currentCall is already null - show error anyway
            let errorMessage =
              'Call failed. Connection rejected. User may not be available, may have blocked you, or may not have favorited you.';
            logger.error(
              '[CallProvider] Call rejected by server (no currentCall):',
              event.reason || `Close code: ${event.code}`,
              closeInfo,
            );
            setTimeout(() => {
              setSnackbarPayload({message: errorMessage, messageType: 'error'});
            }, 100);
          }

          void stopAudioStreaming();
          dispatch({type: CallActions.END});
        });

        ws.addEventListener('error', error => {
          // Check if socket is already closing/closed - if so, this is likely a normal close event
          // WebSocket error events can fire during normal closures in React Native
          if (ws.readyState === WebSocket.CLOSING || ws.readyState === WebSocket.CLOSED) {
            logger.debug('[CallProvider] Phone call socket error during close (expected)');
            return;
          }
          // Only log as error if socket is still open/connecting
          logger.error('[CallProvider] Phone call socket error', error);
          void stopAudioStreaming();
          dispatch({type: CallActions.END});
        });

        await answerMutation.mutateAsync({callID});
      } catch (error) {
        logger.error('[CallProvider] Failed to answer call', error);
        pendingAudioStartSocketRef.current = null;
        dispatch({type: CallActions.END});
      }
      return true;
    },
    [
      state.currentCall,
      ensureMicrophonePermission,
      answerMutation,
      startAudioWhenReady,
      stopAudioStreaming,
      setSnackbarPayload,
    ],
  );

  const declineCall = useCallback(
    async (callID: string) => {
      try {
        await declineMutation.mutateAsync({callID});
      } catch (error) {
        logger.error('[CallProvider] Failed to decline call', error);
      } finally {
        // End call via CallKit on iOS (reports as declined)
        if (Platform.OS === 'ios') {
          CallKitService.reportEndCallWithReason(callID, CallEndReason.DeclinedElsewhere);
        }
        dispatch({type: CallActions.DECLINE});
      }
    },
    [declineMutation],
  );

  /**
   * Stops this device ringing when the incoming call was answered on another device. The device that
   * answered is already past ringing when the server says so, which leaves its call alone.
   */
  const callAnsweredElsewhere = useCallback(
    (callID: string) => {
      const call = state.currentCall;
      if (!call?.isIncoming || state.state !== CallState.RINGING) {
        return;
      }
      // Compare UUIDs case-insensitively (CallKit returns lowercase, server returns uppercase)
      if (call.callID.toLowerCase() !== callID.toLowerCase()) {
        return;
      }
      logger.debug('[CallProvider] Call answered elsewhere, ending the ringing call', callID);
      if (callUsesCallKitRef.current) {
        CallKitService.reportEndCallWithReason(call.callID, CallEndReason.AnsweredElsewhere);
      }
      dispatch({type: CallActions.END});
    },
    [state.currentCall, state.state],
  );

  /**
   * Tears down the call after the server reports it over (`phoneCallEnded`): the other party hung
   * up or declined, or this user ended it from another device or the notification. Unlike endCall
   * it does not POST a decline back for a call the server has already ended, and it ignores an
   * event for any call but the current one, so a late event for an old call cannot end a new one.
   */
  const callEndedRemotely = useCallback(
    async (callID: string) => {
      const currentCallID = currentCallIDRef.current;
      // Compare UUIDs case-insensitively (CallKit returns lowercase, server returns uppercase)
      if (!currentCallID || currentCallID.toLowerCase() !== callID.toLowerCase()) {
        logger.debug('[CallProvider] Ignoring call ended event for a call that is not current:', callID);
        return;
      }
      if (callStateRef.current === CallState.ENDED || callStateRef.current === CallState.IDLE) {
        return;
      }
      logger.debug('[CallProvider] Call ended by the server', callID);
      phoneSocketRef.current?.close();
      if (Platform.OS === 'ios' && callUsesCallKitRef.current) {
        CallKitService.reportEndCallWithReason(currentCallID, CallEndReason.RemoteEnded);
      }
      callUsesCallKitRef.current = false;
      callKitAudioSessionActiveRef.current = false;
      pendingAudioStartSocketRef.current = null;
      await stopAudioStreaming();
      if (Platform.OS === 'android') {
        dismissCallForegroundNotification();
      }
      dispatch({type: CallActions.END});
    },
    [stopAudioStreaming],
  );

  const endCall = useCallback(async () => {
    const callID = currentCallIDRef.current;
    const callState = callStateRef.current;
    const usesCallKit = callUsesCallKitRef.current;
    const phoneSocket = phoneSocketRef.current;
    logger.debug(
      '[CallProvider] endCall() called - callID:',
      callID,
      'callState:',
      callState,
      'usesCallKit:',
      usesCallKit,
      'stack:',
      new Error().stack?.split('\n').slice(0, 5).join('\n'),
    );

    if (phoneSocket) {
      logger.debug('[CallProvider] endCall() closing phone socket');
      phoneSocket.close();
    }

    if (callID) {
      try {
        logger.debug('[CallProvider] endCall() calling decline mutation for callID:', callID);
        await declineMutation.mutateAsync({callID});
        logger.debug('[CallProvider] endCall() decline mutation succeeded');
      } catch (error) {
        logger.error('[CallProvider] Failed to end call', error);
      }

      // End call via CallKit on iOS (only if this call uses CallKit)
      if (Platform.OS === 'ios' && usesCallKit) {
        CallKitService.endCall(callID);
      }
    } else {
      logger.debug('[CallProvider] endCall() no callID, skipping decline mutation');
    }

    // Reset CallKit flag
    callUsesCallKitRef.current = false;
    callKitAudioSessionActiveRef.current = false;
    pendingAudioStartSocketRef.current = null;

    // Stop audio streaming
    await stopAudioStreaming();

    // Dismiss foreground notification on Android
    if (Platform.OS === 'android') {
      dismissCallForegroundNotification();
    }

    dispatch({type: CallActions.END});
    // State accessed via refs (currentCallIDRef, callStateRef, phoneSocketRef)
    // to keep endCall's identity stable. If state were a dependency, endCall would
    // recreate every second from the duration timer, propagating through CallContext
    // to NotificationDataListener and thrashing its WebSocket handler.
  }, [declineMutation, stopAudioStreaming]);

  // The server gives no answer for a call it could not register (for example, one side still has a
  // stale call), and a callee that never picks up is not reported either, so an outgoing call that has
  // not connected by now is ended instead of waiting forever on "Connecting...".
  const outgoingCallID = state.currentCall && !state.currentCall.isIncoming ? state.currentCall.callID : undefined;
  const isConnectingOutgoing = state.state === CallState.INITIATING || state.state === CallState.CONNECTING;
  useEffect(() => {
    if (!outgoingCallID || !isConnectingOutgoing) {
      return;
    }
    const timeout = setTimeout(() => {
      logger.warn('[CallProvider] Outgoing call timed out before connecting', outgoingCallID);
      setSnackbarPayload({message: 'No answer.', messageType: 'error'});
      void endCall();
    }, OUTGOING_CALL_TIMEOUT_MS);
    return () => clearTimeout(timeout);
  }, [outgoingCallID, isConnectingOutgoing, endCall, setSnackbarPayload]);

  const toggleMute = useCallback(async () => {
    if (muteChangeInFlightRef.current) {
      logger.debug('[CallProvider] toggleMute ignored, a change is already in flight');
      // Do not let a dropped CallKit toggle mark the next, user-initiated one as coming from CallKit.
      muteChangeFromCallKitRef.current = false;
      return;
    }
    const newMutedState = !state.isMuted;
    const fromCallKit = muteChangeFromCallKitRef.current;
    logger.debug('[CallProvider] toggleMute called - newMutedState:', newMutedState, 'fromCallKit:', fromCallKit);

    // Update ref synchronously BEFORE dispatch and CallKit sync
    // This ensures that when CallKit fires its callback, the ref already has the new value
    // and we can correctly detect that the state matches (preventing feedback loop)
    isMutedRef.current = newMutedState;
    muteChangeInFlightRef.current = true;
    setMutePending(true);

    try {
      // Apply to the native engine first, so a rejected change leaves the UI showing the state the
      // microphone is actually in.
      if (audioEngineRef.current) {
        await audioEngineRef.current.setMuted(newMutedState);
      }

      dispatch({type: CallActions.TOGGLE_MUTE});

      // Sync mute state with CallKit on iOS, but only if change didn't originate from CallKit
      // This prevents a feedback loop: CallKit -> app -> CallKit -> app...
      if (Platform.OS === 'ios' && state.currentCall?.callID && !fromCallKit) {
        logger.debug('[CallProvider] Syncing mute state to CallKit:', newMutedState);
        CallKitService.setMuted(state.currentCall.callID, newMutedState);
      }
    } catch (error) {
      logger.error('[CallProvider] Failed to toggle mute:', error);
      isMutedRef.current = !newMutedState;
    } finally {
      // Reset the flag after processing
      muteChangeFromCallKitRef.current = false;
      muteChangeInFlightRef.current = false;
      setMutePending(false);
    }
  }, [state.isMuted, state.currentCall]);

  const toggleSpeaker = useCallback(async () => {
    if (speakerChangeInFlightRef.current) {
      logger.debug('[CallProvider] toggleSpeaker ignored, a change is already in flight');
      return;
    }
    const newSpeakerState = !state.isSpeakerOn;
    speakerChangeInFlightRef.current = true;
    setSpeakerPending(true);

    try {
      // Only show the new route once the native side has accepted it. Dispatching first left the
      // button showing a route the audio was not on whenever the change failed.
      if (audioEngineRef.current) {
        await audioEngineRef.current.setSpeakerOn(newSpeakerState);
      }
      dispatch({type: CallActions.TOGGLE_SPEAKER});
    } catch (error) {
      logger.error('[CallProvider] Failed to toggle speaker:', error);
    } finally {
      speakerChangeInFlightRef.current = false;
      setSpeakerPending(false);
    }
  }, [state.isSpeakerOn]);

  // Duration timer
  useEffect(() => {
    if (state.state === CallState.ACTIVE && state.currentCall) {
      // Start duration timer
      durationIntervalRef.current = setInterval(() => {
        if (state.currentCall?.startTime) {
          const duration = Math.floor((Date.now() - state.currentCall.startTime.getTime()) / 1000);
          dispatch({type: CallActions.UPDATE_DURATION, payload: duration});
        }
      }, 1000);
    } else if (durationIntervalRef.current) {
      // Clean up intervals
      clearInterval(durationIntervalRef.current);
      durationIntervalRef.current = null;
    }

    return () => {
      if (durationIntervalRef.current) {
        clearInterval(durationIntervalRef.current);
      }
    };
  }, [state.state, state.currentCall]);

  // Android foreground notification: shown while the call is active (and re-sent when the mute
  // state changes), removed when it ends. The system counts the call time itself.
  useEffect(() => {
    if (Platform.OS !== 'android') {
      return;
    }
    if (state.state === CallState.ACTIVE && state.currentCall?.startTime) {
      showCallForegroundNotification(state.currentCall, currentAccountID, state.currentCall.startTime, state.isMuted);
    } else if (state.state === CallState.ENDED) {
      dismissCallForegroundNotification();
    }
  }, [state.state, state.currentCall, state.isMuted, currentAccountID]);

  // Sync call state with CallKit on iOS
  useEffect(() => {
    if (Platform.OS !== 'ios' || !state.currentCall) {
      return;
    }

    const callID = state.currentCall.callID;

    // Report call connected when state becomes ACTIVE
    if (state.state === CallState.ACTIVE) {
      CallKitService.reportCallConnected(callID);
    }

    // Report call ended when state becomes ENDED or IDLE
    if (state.state === CallState.ENDED) {
      CallKitService.endCall(callID);
    }
  }, [state.state, state.currentCall]);

  /**
   * Answers the ringing call after the user accepted it in the CallKit UI, and opens the call screen.
   * Declines it instead when the microphone permission is refused.
   */
  const answerFromCallKit = useCallback(
    async (callID: string) => {
      answeredViaCallKitRef.current = true;
      if (!(await answerCall(callID))) {
        // Left ringing, so CallKit's answered call would otherwise hang with nothing behind it.
        await declineCall(callID);
        return;
      }

      // Navigate to ActiveCallScreen after answering
      // When device is unlocked, iOS hands control to the app after CallKit answer
      // Must navigate to the tab first since ActiveCallScreen is in a nested navigator
      logger.debug('[CallProvider] Navigating to ActiveCallScreen after CallKit answer');
      openPath(AppPaths.krakenTalkActiveCall({callID}), {inTab: true});
    },
    [answerCall, declineCall],
  );

  // Set CallKit event handlers once on mount
  // Use refs to access current state (avoids stale closure issues)
  useEffect(() => {
    if (Platform.OS !== 'ios') {
      return;
    }

    CallKitService.setEventHandlers({
      onAnswerCall: (callUUID: string) => {
        // User answered via CallKit UI
        // Use refs to get current state (avoids stale closure)
        const currentCallID = currentCallIDRef.current;
        const currentState = callStateRef.current;
        logger.debug(
          '[CallProvider] CallKit answerCall event for:',
          callUUID,
          'currentCallID:',
          currentCallID,
          'callState:',
          currentState,
        );

        // Compare UUIDs case-insensitively (CallKit returns lowercase, server returns uppercase)
        const uuidsMatch = currentCallID?.toLowerCase() === callUUID.toLowerCase();

        if (uuidsMatch && currentState === CallState.RINGING) {
          // Use the original currentCallID (uppercase) for consistency with server
          void answerFromCallKit(currentCallID!);
        } else {
          // The call may not have reached the ringing state here yet. The effect below answers it
          // once it does, and drops the answer if a different call turns up.
          logger.debug('[CallProvider] CallKit answerCall is not for a ringing call yet - holding it');
          pendingCallKitAnswerRef.current = callUUID;
        }
      },
      onEndCall: (callUUID: string) => {
        const currentCallID = currentCallIDRef.current;
        const currentState = callStateRef.current;
        const usesCallKit = callUsesCallKitRef.current;
        const uuidsMatch = currentCallID?.toLowerCase() === callUUID.toLowerCase();
        logger.debug(
          '[CallProvider] CallKit endCall event for:',
          callUUID,
          'currentCallID:',
          currentCallID,
          'callState:',
          currentState,
          'usesCallKit:',
          usesCallKit,
        );

        // Only process CallKit events for calls that actually use CallKit (incoming calls)
        if (!usesCallKit) {
          logger.debug('[CallProvider] CallKit endCall ignored - call does not use CallKit');
          return;
        }

        // Compare UUIDs case-insensitively (CallKit returns lowercase, server returns uppercase)
        if (uuidsMatch) {
          logger.debug('[CallProvider] CallKit endCall matched current call - calling endCall()');
          void endCall();
        } else {
          logger.debug('[CallProvider] CallKit endCall did NOT match current call - ignoring');
        }
      },
      onMuteCall: (muted: boolean, callUUID: string) => {
        // User toggled mute via CallKit UI
        const currentCallID = currentCallIDRef.current;
        const currentMuteState = isMutedRef.current;
        logger.debug(
          '[CallProvider] CallKit mute event:',
          muted,
          'for:',
          callUUID,
          'currentCallID:',
          currentCallID,
          'currentMuteState:',
          currentMuteState,
        );
        // Compare UUIDs case-insensitively (CallKit returns lowercase, server returns uppercase)
        const uuidsMatch = currentCallID?.toLowerCase() === callUUID.toLowerCase();
        // Only toggle if the requested state differs from current state
        // This prevents duplicate toggles when we sync state back to CallKit
        if (uuidsMatch && muted !== currentMuteState) {
          logger.debug('[CallProvider] CallKit mute state differs from app state, toggling');
          // Mark that this change originated from CallKit to prevent feedback loop
          muteChangeFromCallKitRef.current = true;
          void toggleMute();
        } else if (uuidsMatch) {
          logger.debug('[CallProvider] CallKit mute state matches app state, ignoring');
        }
      },
      onAudioSessionActivated: () => {
        callKitAudioSessionActiveRef.current = true;
        logger.debug('[CallProvider] CallKit audio session activated');

        const pendingSocket = pendingAudioStartSocketRef.current;
        if (pendingSocket) {
          // Complete deferred start only after the system confirms audio-session activation.
          logger.debug('[CallProvider] Starting deferred audio after CallKit activation');
          pendingAudioStartSocketRef.current = null;
          void startAudioStreaming(pendingSocket);
        }
      },
      onIncomingCallDisplayed: call => {
        receiveCall(
          call.callID,
          {
            userID: call.callerID,
            username: call.username,
            displayName: call.displayName,
            userImage: call.userImage,
          },
          {alreadyDisplayed: true, accountID: call.accountID},
        );
      },
    });
  }, [answerFromCallKit, endCall, toggleMute, startAudioStreaming, receiveCall]);

  // A natively reported call needs the session before it can be answered, and may be for an account
  // other than the current one. This runs once the call is ringing here and the account is known.
  useEffect(() => {
    const call = state.currentCall;
    if (!isIOS || !call || state.state !== CallState.RINGING || !currentAccountID) {
      return;
    }
    const callAccountID = callAccountIDRef.current;
    if (callAccountID && callAccountID !== currentAccountID) {
      // The phone socket and the answer request both go to the current account's server as the
      // current user, so this call cannot be answered from here.
      logger.warn('[CallProvider] Incoming call is for another account, ending it');
      pendingCallKitAnswerRef.current = undefined;
      CallKitService.reportEndCallWithReason(call.callID, CallEndReason.Failed);
      callUsesCallKitRef.current = false;
      dispatch({type: CallActions.END});
      setSnackbarPayload({
        message: 'Missed a KrakenTalk call for another account. Switch accounts to take its calls.',
        messageType: 'info',
      });
      return;
    }
    const pendingAnswer = pendingCallKitAnswerRef.current;
    if (!pendingAnswer) {
      return;
    }
    pendingCallKitAnswerRef.current = undefined;
    if (pendingAnswer.toLowerCase() === call.callID.toLowerCase()) {
      void answerFromCallKit(call.callID);
    }
  }, [state.currentCall, state.state, currentAccountID, answerFromCallKit, setSnackbarPayload]);

  // Native code can end a ringing CallKit call while this app's socket handler is off in the
  // background: the ring timed out, the caller hung up, or it was answered on another device. On
  // return to the foreground, stop ringing here too if CallKit no longer has the call.
  useEffect(() => {
    if (!isIOS || appState !== 'active') {
      return;
    }
    const received = lastReceivedCallRef.current;
    // A call received a moment ago may not have reached CallKit yet.
    const settled = received && Date.now() - received.at > 3000;
    if (!received || !settled || !callUsesCallKitRef.current || callStateRef.current !== CallState.RINGING) {
      return;
    }
    let cancelled = false;
    CallKitService.hasCall(received.callID)
      .then(exists => {
        const stillRinging =
          callStateRef.current === CallState.RINGING && lastReceivedCallRef.current?.callID === received.callID;
        if (!exists && !cancelled && stillRinging) {
          logger.debug('[CallProvider] CallKit no longer has the ringing call, ending it');
          callUsesCallKitRef.current = false;
          dispatch({type: CallActions.END});
        }
      })
      .catch(error => logger.error('[CallProvider] Failed to check CallKit calls', error));
    return () => {
      cancelled = true;
    };
  }, [appState]);

  const value = {
    currentCall: state.currentCall,
    callState: state.state,
    isMuted: state.isMuted,
    isSpeakerOn: state.isSpeakerOn,
    callDuration: state.duration,
    isMutePending,
    isSpeakerPending,
    initiateCall,
    receiveCall,
    answerCall,
    declineCall,
    callAnsweredElsewhere,
    callEndedRemotely,
    endCall,
    toggleMute,
    toggleSpeaker,
  };

  return <CallContext.Provider value={value}>{children}</CallContext.Provider>;
};
