import {CallState} from '#src/Context/Contexts/CallContext';
import {type CallSocketClose, getCallFailureMessage} from '#src/Libraries/Call/CallFailure';
import {CallActions, callReducer, initialCallState} from '#src/Reducers/Call/CallReducer';
import type {UserHeader} from '#src/Structs/ControllerStructs';

const close = (overrides: Partial<CallSocketClose> = {}): CallSocketClose => ({
  code: 1000,
  socketOpened: true,
  msSinceCreation: 60_000,
  ...overrides,
});

describe('getCallFailureMessage', () => {
  it('has nothing to say about a normal hang-up', () => {
    expect(getCallFailureMessage(close())).toBeUndefined();
    expect(getCallFailureMessage(close({msSinceCreation: 1000}))).toBeUndefined();
  });

  it('reports a socket that never opened, even when it closed cleanly', () => {
    expect(getCallFailureMessage(close({socketOpened: false, msSinceCreation: 100}))).toMatch(/Connection rejected/);
  });

  it("does not show the socket library's own reason for a socket that never opened", () => {
    const message = getCallFailureMessage(close({socketOpened: false, reason: 'timeout'}));
    expect(message).toMatch(/Connection rejected/);
    expect(message).not.toMatch(/timeout/);
  });

  it("shows the server's reason, on an outgoing call as well as an incoming one", () => {
    const closed = close({code: 1008, reason: 'User is busy.', msSinceCreation: 100});
    expect(getCallFailureMessage(closed)).toBe('Call failed. User is busy.');
  });

  it('reports an error close soon after opening, but not one that ends a call in progress', () => {
    expect(getCallFailureMessage(close({code: 1006, msSinceCreation: 1000}))).toMatch(/Connection lost/);
    expect(getCallFailureMessage(close({code: 4001, msSinceCreation: 1000}))).toMatch(/4001/);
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

describe('ending a call late', () => {
  const remoteUser: UserHeader = {userID: 'u1', username: 'sam', isFavorite: false} as unknown as UserHeader;
  const inCall = callReducer(initialCallState, {type: CallActions.INITIATE, payload: {callID: 'C2', remoteUser}});

  it('leaves alone a call that started since', () => {
    expect(callReducer(inCall, {type: CallActions.END, callID: 'c1', failureMessage: 'No answer.'})).toBe(inCall);
    expect(callReducer(inCall, {type: CallActions.DECLINE, callID: 'c1'})).toBe(inCall);
  });

  it('ends its own call, whatever the case of the ID', () => {
    expect(callReducer(inCall, {type: CallActions.END, callID: 'c2'}).state).toBe(CallState.ENDED);
  });
});
