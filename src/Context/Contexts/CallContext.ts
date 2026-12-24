import {createContext, useContext} from 'react';
import type ReconnectingWebSocket from 'reconnecting-websocket';

import type {UserHeader} from '#src/Structs/ControllerStructs';

export enum CallState {
  IDLE = 'idle',
  INITIATING = 'initiating',
  RINGING = 'ringing',
  CONNECTING = 'connecting',
  ACTIVE = 'active',
  ENDING = 'ending',
  ENDED = 'ended',
}

export interface CallData {
  callID: string;
  remoteUser: UserHeader;
  isIncoming: boolean;
  startTime: Date | null;
  phoneSocket: ReconnectingWebSocket | null;
}

export interface ReceiveCallOptions {
  /** False to ring in the app's own screen instead of CallKit (the iOS simulator). */
  useCallKit?: boolean;
  /** True when native code has already shown the call through CallKit. */
  alreadyDisplayed?: boolean;
  /** The account the call is for, when the report says. */
  accountID?: string;
}

export interface CallContextType {
  // State
  currentCall: CallData | null;
  callState: CallState;
  isMuted: boolean;
  isSpeakerOn: boolean;
  callDuration: number;
  /** Why the last call failed, already shown to the user. Undefined if it ended normally or has not ended. */
  callFailureMessage?: string;
  /** True while a mute change is being applied to the native audio engine. */
  isMutePending: boolean;
  /** True while an audio route change is being applied to the native audio engine. */
  isSpeakerPending: boolean;

  // Actions
  /** Resolves false when the microphone permission was refused, so no call was placed. */
  initiateCall: (userHeader: UserHeader) => Promise<boolean>;
  receiveCall: (callID: string, callerUserHeader: UserHeader, options?: ReceiveCallOptions) => void;
  /** Resolves false when the call was left ringing: no such call, or the microphone permission was refused. */
  answerCall: (callID: string) => Promise<boolean>;
  declineCall: (callID: string) => Promise<void>;
  callAnsweredElsewhere: (callID: string) => void;
  /**
   * Ends the current call locally after the server reports it over, without POSTing a decline.
   * Ignored unless `callID` is the current call.
   */
  callEndedRemotely: (callID: string) => Promise<void>;
  endCall: () => Promise<void>;
  toggleMute: () => void;
  toggleSpeaker: () => void;
}

export const CallContext = createContext<CallContextType | undefined>(undefined);

export const useCall = () => {
  const context = useContext(CallContext);
  if (context === undefined) {
    throw new Error('useCall must be used within a CallProvider');
  }
  return context;
};
