import {type CallData, CallState} from '#src/Context/Contexts/CallContext';
import {isSameCall} from '#src/Libraries/Call/CallID';
import type {UserHeader} from '#src/Structs/ControllerStructs';

export enum CallActions {
  INITIATE = 'INITIATE',
  RECEIVE = 'RECEIVE',
  ANSWER = 'ANSWER',
  DECLINE = 'DECLINE',
  CONNECT = 'CONNECT',
  END = 'END',
  UPDATE_DURATION = 'UPDATE_DURATION',
  TOGGLE_MUTE = 'TOGGLE_MUTE',
  TOGGLE_SPEAKER = 'TOGGLE_SPEAKER',
  SET_SOCKET = 'SET_SOCKET',
}

export type CallActionType =
  | {type: CallActions.INITIATE; payload: {callID: string; remoteUser: UserHeader}}
  | {type: CallActions.RECEIVE; payload: {callID: string; remoteUser: UserHeader}}
  | {type: CallActions.ANSWER; payload: {callID: string}}
  | {type: CallActions.DECLINE; callID: string}
  | {type: CallActions.CONNECT}
  | {type: CallActions.END; callID?: string; failureMessage?: string}
  | {type: CallActions.UPDATE_DURATION; payload: number}
  | {type: CallActions.TOGGLE_MUTE}
  | {type: CallActions.TOGGLE_SPEAKER}
  | {type: CallActions.SET_SOCKET; payload: any};

export interface CallStateType {
  currentCall: CallData | null;
  state: CallState;
  isMuted: boolean;
  isSpeakerOn: boolean;
  duration: number;
  /** Why the call that just ended failed. Undefined if it ended normally. */
  failureMessage?: string;
}

export const initialCallState: CallStateType = {
  currentCall: null,
  state: CallState.IDLE,
  isMuted: false,
  isSpeakerOn: false,
  duration: 0,
};

/**
 * Whether an action that ends a call is about one that another call has since replaced. Ending a call takes time on a
 * slow network, and another may have started by the time it finishes.
 */
const isForReplacedCall = (state: CallStateType, callID?: string): boolean =>
  !!callID && !!state.currentCall && !isSameCall(state.currentCall.callID, callID);

export const callReducer = (state: CallStateType, action: CallActionType): CallStateType => {
  switch (action.type) {
    case CallActions.INITIATE:
      return {
        ...state,
        currentCall: {
          callID: action.payload.callID,
          remoteUser: action.payload.remoteUser,
          isIncoming: false,
          startTime: null,
          phoneSocket: null,
        },
        state: CallState.INITIATING,
        duration: 0,
        failureMessage: undefined,
      };

    case CallActions.RECEIVE:
      return {
        ...state,
        currentCall: {
          callID: action.payload.callID,
          remoteUser: action.payload.remoteUser,
          isIncoming: true,
          startTime: null,
          phoneSocket: null,
        },
        state: CallState.RINGING,
        duration: 0,
        failureMessage: undefined,
      };

    case CallActions.ANSWER:
      return {
        ...state,
        state: CallState.CONNECTING,
      };

    case CallActions.CONNECT:
      return {
        ...state,
        state: CallState.ACTIVE,
        currentCall: state.currentCall
          ? {
              ...state.currentCall,
              startTime: new Date(),
            }
          : null,
      };

    case CallActions.DECLINE:
      if (isForReplacedCall(state, action.callID)) {
        return state;
      }
      return {
        ...initialCallState,
        state: CallState.ENDED,
      };

    case CallActions.END:
      if (isForReplacedCall(state, action.callID)) {
        return state;
      }
      return {
        ...initialCallState,
        state: CallState.ENDED,
        // One call can be ended more than once (its socket closing, the hang-up finishing). A later END that knows no
        // reason must not lose the one already given.
        failureMessage: action.failureMessage ?? (state.state === CallState.ENDED ? state.failureMessage : undefined),
      };

    case CallActions.UPDATE_DURATION:
      return {
        ...state,
        duration: action.payload,
      };

    case CallActions.TOGGLE_MUTE:
      return {
        ...state,
        isMuted: !state.isMuted,
      };

    case CallActions.TOGGLE_SPEAKER:
      return {
        ...state,
        isSpeakerOn: !state.isSpeakerOn,
      };

    case CallActions.SET_SOCKET:
      return {
        ...state,
        currentCall: state.currentCall
          ? {
              ...state.currentCall,
              phoneSocket: action.payload,
            }
          : null,
      };

    default:
      return state;
  }
};
