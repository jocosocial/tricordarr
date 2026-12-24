import {CallState} from '#src/Context/Contexts/CallContext';
import {type CallSocketClose, getCallFailureMessage} from '#src/Libraries/Call/CallFailure';
import {CallActions, callReducer, initialCallState} from '#src/Reducers/Call/CallReducer';
import type {UserHeader} from '#src/Structs/ControllerStructs';

const close = (overrides: Partial<CallSocketClose> = {}): CallSocketClose => ({
  code: 1000,
  wasClean: true,
  socketOpened: true,
  msSinceCreation: 60_000,
  callDurationMs: 55_000,
  ...overrides,
});

describe('getCallFailureMessage', () => {
  it('has nothing to say about a normal hang-up', () => {
    expect(getCallFailureMessage(close())).toBeUndefined();
    expect(getCallFailureMessage(close({msSinceCreation: 1000, callDurationMs: 500}))).toBeUndefined();
  });

  it('reports a socket that never opened, even when it closed cleanly', () => {
    const closed = close({socketOpened: false, msSinceCreation: 100, callDurationMs: 0});
    expect(getCallFailureMessage(closed)).toMatch(/Connection rejected/);
    expect(getCallFailureMessage({...closed, callDurationMs: undefined})).toMatch(/Connection rejected/);
  });

  it("prefers the server's reason", () => {
    const closed = close({code: 1008, reason: 'User is busy.', msSinceCreation: 100, callDurationMs: 0});
    expect(getCallFailureMessage(closed)).toBe('Call failed. User is busy.');
  });

  it('reports an error close soon after opening, but not one that ends a call in progress', () => {
    expect(getCallFailureMessage(close({code: 1006, msSinceCreation: 1000, callDurationMs: 0}))).toMatch(
      /Connection lost/,
    );
    expect(getCallFailureMessage(close({code: 4001, msSinceCreation: 1000, callDurationMs: 0}))).toMatch(/4001/);
    expect(getCallFailureMessage(close({code: 1006}))).toBeUndefined();
  });
});

describe('the reason a call failed', () => {
  const remoteUser: UserHeader = {userID: 'u1', username: 'sam', isFavorite: false} as unknown as UserHeader;
  const ringing = callReducer(initialCallState, {type: CallActions.INITIATE, payload: {callID: 'c1', remoteUser}});

  it('survives the same call being ended again without one', () => {
    const failed = callReducer(ringing, {type: CallActions.END, failureMessage: 'No answer.'});
    expect(failed).toMatchObject({state: CallState.ENDED, currentCall: null, failureMessage: 'No answer.'});
    expect(callReducer(failed, {type: CallActions.END}).failureMessage).toBe('No answer.');
  });

  it('does not carry over to the next call', () => {
    const failed = callReducer(ringing, {type: CallActions.END, failureMessage: 'No answer.'});
    const next = callReducer(failed, {type: CallActions.INITIATE, payload: {callID: 'c2', remoteUser}});
    expect(next.failureMessage).toBeUndefined();
    expect(callReducer(next, {type: CallActions.END}).failureMessage).toBeUndefined();
  });
});
