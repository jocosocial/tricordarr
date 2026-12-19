import {UserAccessLevel} from '#src/Enums/UserAccessLevel';
import {
  clearPendingSignIn,
  getPendingSignIn,
  type PendingSignIn,
  stashPendingSignIn,
} from '#src/Libraries/Account/PendingSignIn';
import {joinUserIDs, splitUserIDs} from '#src/Libraries/Users/UserIDList';

describe('UserIDList', () => {
  it('round-trips user IDs through one URL-safe string', () => {
    const ids = ['3f0c2a9e-0000-4000-8000-000000000001', '3f0c2a9e-0000-4000-8000-000000000002'];
    expect(splitUserIDs(joinUserIDs(ids))).toEqual(ids);
  });

  it('treats a missing or empty param as no users', () => {
    expect(splitUserIDs(undefined)).toEqual([]);
    expect(splitUserIDs('')).toEqual([]);
    expect(joinUserIDs([])).toBe('');
  });

  it('drops empty segments', () => {
    expect(splitUserIDs('a,,b,')).toEqual(['a', 'b']);
  });
});

describe('PendingSignIn', () => {
  const pending: PendingSignIn = {
    token: {userID: 'u1', accessLevel: UserAccessLevel.verified, token: 't'},
    siteCookie: null,
    recoveryKey: 'abcd-efgh',
    username: 'sam',
  };

  it('holds a sign-in under an ID until it is cleared', () => {
    const id = stashPendingSignIn(pending);
    expect(getPendingSignIn(id)).toBe(pending);
    // Left in place so a failed sign-in can be retried.
    expect(getPendingSignIn(id)).toBe(pending);
    clearPendingSignIn(id);
    expect(getPendingSignIn(id)).toBeUndefined();
  });

  it('gives each sign-in its own ID', () => {
    expect(stashPendingSignIn(pending)).not.toBe(stashPendingSignIn(pending));
  });

  it('has nothing for a missing ID', () => {
    expect(getPendingSignIn(undefined)).toBeUndefined();
  });
});
