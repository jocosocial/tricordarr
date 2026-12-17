const mockAsyncStore = new Map<string, string>();
const mockSecureStore = new Map<string, string>();
const mockRemovedCacheKeys: string[] = [];
const mockRemovedDraftSessions: string[] = [];
const mockRemovedOutboxSessions: string[] = [];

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

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(async (key: string) => mockSecureStore.get(key) ?? null),
  setItemAsync: jest.fn(async (key: string, value: string) => {
    mockSecureStore.set(key, value);
  }),
  deleteItemAsync: jest.fn(async (key: string) => {
    mockSecureStore.delete(key);
  }),
}));

jest.mock('#src/Libraries/Storage/ComposerDraftStorage', () => ({
  ComposerDraftStorage: {
    removeAllForSession: jest.fn(async (sessionID: string) => {
      mockRemovedDraftSessions.push(sessionID);
    }),
  },
}));
jest.mock('#src/Libraries/Outbox/OutboxStore', () => ({
  OutboxStore: {
    removeAllForSession: jest.fn(async (sessionID: string) => {
      mockRemovedOutboxSessions.push(sessionID);
    }),
  },
}));
jest.mock('#src/Libraries/Storage/QueryCacheStorage', () => ({
  getQueryCacheKey: (sessionID: string) => `query-cache-${sessionID}`,
  queryCacheStorage: {
    removeItem: jest.fn((key: string) => {
      mockRemovedCacheKeys.push(key);
    }),
  },
}));

jest.mock('#src/Libraries/Logger', () => ({
  createLogger: () => ({
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  }),
}));

import {
  getInitialState,
  selectCurrentSession,
  sessionReducer,
  type SessionState,
} from '#src/Context/State/SessionState';
import {SessionStore} from '#src/Context/State/SessionStore';
import {UserAccessLevel} from '#src/Enums/UserAccessLevel';
import {getAccountListEntries} from '#src/Libraries/Account';
import {defaultAccountNotifications, defaultAccountToday} from '#src/Libraries/AppConfig';
import {persistSessionState} from '#src/Libraries/Storage/SessionPersistence';
import {SessionStorage} from '#src/Libraries/Storage/SessionStorage';
import type {Account} from '#src/Structs/SessionStructs';

const SERVER = 'https://twitarr.com';
const OTHER_SERVER = 'https://beta.twitarr.com';

const t = (n: number) => new Date(2026, 0, 1, 0, 0, n).toISOString();

const makeAccount = (id: string, userID: string, serverUrl = SERVER): Account => ({
  accountID: id,
  serverUrl,
  userID,
  username: userID,
  accessLevel: UserAccessLevel.verified,
  status: 'signedIn',
  notifications: defaultAccountNotifications(),
  today: defaultAccountToday(),
  enableEasterEgg: false,
  dismissMinAccessWarning: false,
  createdAt: t(0),
  lastUsedAt: t(0),
});

const token = (userID: string) => ({userID, accessLevel: UserAccessLevel.verified, token: `token-${userID}`});

const loaded = (): SessionState =>
  sessionReducer(getInitialState(), {
    type: 'loaded',
    accounts: [],
    sessions: [],
    serverProfiles: [],
    tokens: {},
    lastSessionID: null,
  });

const signIn = (state: SessionState, id: string, userID: string, sessionID: string, now: number, serverUrl = SERVER) =>
  sessionReducer(state, {
    type: 'account-signed-in',
    account: makeAccount(id, userID, serverUrl),
    token: token(userID),
    newSessionID: sessionID,
    now: t(now),
  });

describe('sessionReducer', () => {
  it('sign in creates account and session and switches to it', () => {
    const state = signIn(loaded(), 'a1', 'u1', 's1', 1);
    expect(state.accounts).toHaveLength(1);
    expect(state.accounts[0]).toMatchObject({accountID: 'a1', status: 'signedIn'});
    expect(state.tokens.a1).toEqual(token('u1'));
    expect(state.accounts[0].notifications).toEqual(defaultAccountNotifications());
    expect(state.sessions).toHaveLength(1);
    expect(state.currentSessionID).toBe('s1');
    expect(selectCurrentSession(state)?.accountID).toBe('a1');
  });

  it('a second sign in on the same server creates a second account, not an overwrite', () => {
    let state = signIn(loaded(), 'a1', 'u1', 's1', 1);
    state = signIn(state, 'a2', 'u2', 's2', 2);
    expect(state.accounts.map(a => a.accountID)).toEqual(['a2', 'a1']);
    expect(state.tokens.a1).toEqual(token('u1'));
    expect(state.tokens.a2).toEqual(token('u2'));
    expect(state.sessions).toHaveLength(2);
    expect(state.currentSessionID).toBe('s2');
  });

  it('signing in again as the same user upserts the account and reuses its session', () => {
    let state = signIn(loaded(), 'a1', 'u1', 's1', 1);
    state = sessionReducer(state, {type: 'account-signed-out', accountID: 'a1', newSessionID: 'anon', now: t(2)});
    state = signIn(state, 'a-new', 'u1', 's-new', 3);
    expect(state.accounts).toHaveLength(1);
    expect(state.accounts[0]).toMatchObject({accountID: 'a1', status: 'signedIn'});
    expect(state.currentSessionID).toBe('s1');
    expect(state.tokens.a1).toBeDefined();
  });

  it('sign out keeps the row and the other accounts tokens, and falls to the next signed-in account', () => {
    let state = signIn(loaded(), 'a1', 'u1', 's1', 1);
    state = signIn(state, 'a2', 'u2', 's2', 2);
    state = sessionReducer(state, {type: 'account-signed-out', accountID: 'a2', newSessionID: 'anon', now: t(3)});
    expect(state.accounts.find(a => a.accountID === 'a2')?.status).toBe('signedOut');
    expect(state.tokens.a2).toBeUndefined();
    expect(state.tokens.a1).toBeDefined();
    expect(state.currentSessionID).toBe('s1');
  });

  it('sign out of the only account falls to the anonymous session for that server', () => {
    let state = signIn(loaded(), 'a1', 'u1', 's1', 1);
    state = sessionReducer(state, {type: 'account-signed-out', accountID: 'a1', newSessionID: 'anon', now: t(2)});
    const current = selectCurrentSession(state);
    expect(current).toMatchObject({sessionID: 'anon', accountID: null, serverUrl: SERVER});
    expect(state.accounts).toHaveLength(1);
  });

  it('sign out of an inactive account does not move the current session', () => {
    let state = signIn(loaded(), 'a1', 'u1', 's1', 1);
    state = signIn(state, 'a2', 'u2', 's2', 2);
    state = sessionReducer(state, {type: 'account-signed-out', accountID: 'a1', newSessionID: 'anon', now: t(3)});
    expect(state.currentSessionID).toBe('s2');
    expect(state.sessions.some(s => s.sessionID === 'anon')).toBe(false);
  });

  it('removing the current account deletes it, its token and sessions, and switches away', () => {
    let state = signIn(loaded(), 'a1', 'u1', 's1', 1);
    state = signIn(state, 'a2', 'u2', 's2', 2);
    state = sessionReducer(state, {type: 'account-removed', accountID: 'a2', newSessionID: 'anon', now: t(3)});
    expect(state.accounts.map(a => a.accountID)).toEqual(['a1']);
    expect(state.tokens.a2).toBeUndefined();
    expect(state.sessions.some(s => s.accountID === 'a2')).toBe(false);
    expect(state.currentSessionID).toBe('s1');
  });

  it('removing an inactive account leaves the current session alone', () => {
    let state = signIn(loaded(), 'a1', 'u1', 's1', 1);
    state = signIn(state, 'a2', 'u2', 's2', 2);
    state = sessionReducer(state, {type: 'account-removed', accountID: 'a1', newSessionID: 'anon', now: t(3)});
    expect(state.currentSessionID).toBe('s2');
    expect(state.accounts.map(a => a.accountID)).toEqual(['a2']);
    expect(state.sessions.map(s => s.sessionID)).toEqual(['s2']);
  });

  it('removing the last account falls to an anonymous session on its server', () => {
    let state = signIn(loaded(), 'a1', 'u1', 's1', 1);
    state = sessionReducer(state, {type: 'account-removed', accountID: 'a1', newSessionID: 'anon', now: t(2)});
    expect(selectCurrentSession(state)).toMatchObject({sessionID: 'anon', accountID: null, serverUrl: SERVER});
    expect(state.accounts).toHaveLength(0);
  });

  it('switching orders accounts most recently used first', () => {
    let state = signIn(loaded(), 'a1', 'u1', 's1', 1);
    state = signIn(state, 'a2', 'u2', 's2', 2);
    state = signIn(state, 'a3', 'u3', 's3', 3);
    expect(state.accounts.map(a => a.accountID)).toEqual(['a3', 'a2', 'a1']);
    state = sessionReducer(state, {type: 'switched-to-session', sessionID: 's1', now: t(4)});
    expect(state.accounts.map(a => a.accountID)).toEqual(['a1', 'a3', 'a2']);
    expect(state.currentSessionID).toBe('s1');
    expect(state.sessions.find(s => s.sessionID === 's1')?.lastUsedAt).toBe(t(4));
  });

  it('ignores a stale account-revoked from a session that is no longer current', () => {
    let state = signIn(loaded(), 'a1', 'u1', 's1', 1);
    state = signIn(state, 'a2', 'u2', 's2', 2);
    const after = sessionReducer(state, {
      type: 'account-revoked',
      accountID: 'a1',
      sourceSessionID: 's1',
      newSessionID: 'anon',
      now: t(3),
    });
    expect(after).toBe(state);
    expect(after.tokens.a1).toBeDefined();
  });

  it('ignores stale account-updated and server-profile-updated actions', () => {
    let state = signIn(loaded(), 'a1', 'u1', 's1', 1);
    state = signIn(state, 'a2', 'u2', 's2', 2);
    expect(
      sessionReducer(state, {
        type: 'account-updated',
        accountID: 'a1',
        patch: {username: 'late'},
        sourceSessionID: 's1',
      }),
    ).toBe(state);
    expect(
      sessionReducer(state, {
        type: 'server-profile-updated',
        serverUrl: SERVER,
        patch: {cruiseLength: 9},
        sourceSessionID: 's1',
        now: t(3),
      }),
    ).toBe(state);
  });

  it('revoked clears the token only, keeping the row, and switches away', () => {
    let state = signIn(loaded(), 'a1', 'u1', 's1', 1);
    state = signIn(state, 'a2', 'u2', 's2', 2);
    state = sessionReducer(state, {
      type: 'account-revoked',
      accountID: 'a2',
      sourceSessionID: 's2',
      newSessionID: 'anon',
      now: t(3),
    });
    expect(state.accounts.find(a => a.accountID === 'a2')?.status).toBe('revoked');
    expect(state.tokens.a2).toBeUndefined();
    expect(state.tokens.a1).toBeDefined();
    expect(state.accounts.find(a => a.accountID === 'a2')?.notifications).toBeDefined();
    expect(state.sessions.some(s => s.accountID === 'a2')).toBe(true);
    expect(state.currentSessionID).toBe('s1');
  });

  it('applies a fresh account-updated for the current session', () => {
    let state = signIn(loaded(), 'a1', 'u1', 's1', 1);
    state = sessionReducer(state, {
      type: 'account-updated',
      accountID: 'a1',
      patch: {username: 'grant', accessLevel: UserAccessLevel.moderator},
      sourceSessionID: 's1',
    });
    expect(state.accounts[0]).toMatchObject({username: 'grant', accessLevel: UserAccessLevel.moderator});
  });

  it('switching to a server finds or creates its anonymous session', () => {
    let state = signIn(loaded(), 'a1', 'u1', 's1', 1);
    state = sessionReducer(state, {
      type: 'switched-to-server',
      serverUrl: OTHER_SERVER,
      newSessionID: 'srv',
      now: t(2),
    });
    expect(selectCurrentSession(state)).toMatchObject({sessionID: 'srv', accountID: null, serverUrl: OTHER_SERVER});
    state = sessionReducer(state, {type: 'switched-to-session', sessionID: 's1', now: t(3)});
    state = sessionReducer(state, {
      type: 'switched-to-server',
      serverUrl: OTHER_SERVER,
      newSessionID: 'srv-again',
      now: t(4),
    });
    expect(state.currentSessionID).toBe('srv');
    expect(state.sessions).toHaveLength(2);
  });

  it('keeps one session per server and account whatever the pre-registration mode', () => {
    let state = signIn(loaded(), 'a1', 'u1', 's1', 1);
    state = sessionReducer(state, {type: 'switched-to-server', serverUrl: SERVER, newSessionID: 'anon', now: t(2)});
    state = sessionReducer(state, {
      type: 'server-profile-updated',
      serverUrl: SERVER,
      patch: {preRegistrationMode: true},
      now: t(3),
    });
    state = sessionReducer(state, {type: 'switched-to-server', serverUrl: SERVER, newSessionID: 'anon-2', now: t(4)});
    state = sessionReducer(state, {type: 'switched-to-session', sessionID: 's1', now: t(5)});
    state = signIn(state, 'a1', 'u1', 's1-again', 6);
    expect(state.sessions.map(s => s.sessionID).sort()).toEqual(['anon', 's1']);
  });

  it('signing in from an anonymous session on the same server replaces it', () => {
    let state = sessionReducer(loaded(), {
      type: 'switched-to-server',
      serverUrl: SERVER,
      newSessionID: 'anon',
      now: t(1),
    });
    state = signIn(state, 'a1', 'u1', 's1', 2);
    expect(state.sessions.map(s => s.sessionID)).toEqual(['s1']);
    expect(state.currentSessionID).toBe('s1');
  });

  it('signing in again after signing out of the only account leaves no anonymous session', () => {
    let state = signIn(loaded(), 'a1', 'u1', 's1', 1);
    state = sessionReducer(state, {type: 'account-signed-out', accountID: 'a1', newSessionID: 'anon', now: t(2)});
    state = signIn(state, 'a-new', 'u1', 's-new', 3);
    expect(state.sessions.map(s => s.sessionID)).toEqual(['s1']);
  });

  it('signing in keeps anonymous sessions that are not current or are on another server', () => {
    let state = sessionReducer(loaded(), {
      type: 'switched-to-server',
      serverUrl: OTHER_SERVER,
      newSessionID: 'anon-other',
      now: t(1),
    });
    state = signIn(state, 'a1', 'u1', 's1', 2);
    expect(state.sessions.map(s => s.sessionID).sort()).toEqual(['anon-other', 's1']);

    state = sessionReducer(state, {type: 'switched-to-server', serverUrl: SERVER, newSessionID: 'anon', now: t(3)});
    state = sessionReducer(state, {type: 'switched-to-session', sessionID: 's1', now: t(4)});
    state = signIn(state, 'a2', 'u2', 's2', 5);
    expect(state.sessions.map(s => s.sessionID).sort()).toEqual(['anon', 'anon-other', 's1', 's2']);
  });

  it('removing the current anonymous session falls back to the most recently used one', () => {
    let state = signIn(loaded(), 'a1', 'u1', 's1', 1);
    state = sessionReducer(state, {
      type: 'switched-to-server',
      serverUrl: OTHER_SERVER,
      newSessionID: 'srv',
      now: t(2),
    });
    state = sessionReducer(state, {type: 'session-removed', sessionID: 'srv', now: t(3)});
    expect(state.currentSessionID).toBe('s1');
    expect(state.sessions.map(s => s.sessionID)).toEqual(['s1']);
  });

  it('removing the current anonymous session does not fall back to a signed-out account', () => {
    let state = signIn(loaded(), 'a1', 'u1', 's1', 1);
    state = signIn(state, 'a2', 'u2', 's2', 2);
    state = sessionReducer(state, {type: 'account-signed-out', accountID: 'a1', newSessionID: 'anon', now: t(3)});
    // s1 is now the most recently used session, but its account has no token.
    state = sessionReducer(state, {type: 'switched-to-session', sessionID: 's1', now: t(4)});
    state = sessionReducer(state, {
      type: 'switched-to-server',
      serverUrl: OTHER_SERVER,
      newSessionID: 'srv',
      now: t(5),
    });
    state = sessionReducer(state, {type: 'session-removed', sessionID: 'srv', now: t(6)});
    expect(state.currentSessionID).toBe('s2');
  });

  it('removing the last session leaves no current session', () => {
    let state = sessionReducer(loaded(), {
      type: 'switched-to-server',
      serverUrl: SERVER,
      newSessionID: 'anon',
      now: t(1),
    });
    state = sessionReducer(state, {type: 'session-removed', sessionID: 'anon', now: t(2)});
    expect(state.sessions).toHaveLength(0);
    expect(state.currentSessionID).toBeNull();
  });

  it('updates notification settings for one account only, merging the push toggles', () => {
    let state = signIn(loaded(), 'a1', 'u1', 's1', 1);
    state = signIn(state, 'a2', 'u2', 's2', 2);
    state = sessionReducer(state, {
      type: 'notifications-updated',
      accountID: 'a1',
      patch: {pushNotifications: {forumMention: false}},
    });
    const notificationsOf = (id: string) => state.accounts.find(a => a.accountID === id)!.notifications;
    expect(notificationsOf('a1').pushNotifications.forumMention).toBe(false);
    // Only the named toggle changed.
    expect(notificationsOf('a1').pushNotifications.fezUnreadMsg).toBe(true);
    expect(notificationsOf('a2').pushNotifications.forumMention).toBe(true);
  });

  it('a toggle patch writes a new accounts list without mutating the old one, so persistence sees it', () => {
    const before = signIn(loaded(), 'a1', 'u1', 's1', 1);
    const after = sessionReducer(before, {
      type: 'notifications-updated',
      accountID: 'a1',
      patch: {pushNotifications: {forumMention: false}},
    });
    expect(after.accounts).not.toBe(before.accounts);
    expect(before.accounts[0].notifications.pushNotifications.forumMention).toBe(true);
  });

  it('a new account does not share notification objects with another account', () => {
    let state = signIn(loaded(), 'a1', 'u1', 's1', 1);
    state = signIn(state, 'a2', 'u2', 's2', 2);
    const [a2, a1] = state.accounts;
    expect(a1.notifications.pushNotifications).not.toBe(a2.notifications.pushNotifications);
  });

  it('signing in to an account the device already holds keeps its notification settings', () => {
    let state = signIn(loaded(), 'a1', 'u1', 's1', 1);
    state = sessionReducer(state, {
      type: 'notifications-updated',
      accountID: 'a1',
      patch: {backgroundNotifications: false},
    });
    state = signIn(state, 'a1-again', 'u1', 's1b', 2);
    expect(state.accounts).toHaveLength(1);
    expect(state.accounts[0].notifications.backgroundNotifications).toBe(false);
  });

  it('Today settings are per account and survive signing in again', () => {
    let state = signIn(loaded(), 'a1', 'u1', 's1', 1);
    state = signIn(state, 'a2', 'u2', 's2', 2);
    state = sessionReducer(state, {type: 'today-updated', accountID: 'a1', patch: {hidden: {moderator: true}}});
    state = sessionReducer(state, {type: 'today-updated', accountID: 'a1', patch: {snoozedUntil: {dailyTheme: 99}}});
    expect(state.accounts.find(a => a.accountID === 'a1')?.today).toEqual({
      hidden: {moderator: true},
      snoozedUntil: {dailyTheme: 99},
    });
    expect(state.accounts.find(a => a.accountID === 'a2')?.today).toEqual(defaultAccountToday());
    state = signIn(state, 'a1-again', 'u1', 's1b', 3);
    expect(state.accounts.find(a => a.accountID === 'a1')?.today.hidden.moderator).toBe(true);
  });

  it('the Easter egg is per account and survives signing in again', () => {
    let state = signIn(loaded(), 'a1', 'u1', 's1', 1);
    state = signIn(state, 'a2', 'u2', 's2', 2);
    state = sessionReducer(state, {type: 'account-settings-updated', accountID: 'a1', patch: {enableEasterEgg: true}});
    expect(state.accounts.find(a => a.accountID === 'a1')?.enableEasterEgg).toBe(true);
    expect(state.accounts.find(a => a.accountID === 'a2')?.enableEasterEgg).toBe(false);
    state = signIn(state, 'a1-again', 'u1', 's1b', 3);
    expect(state.accounts.find(a => a.accountID === 'a1')?.enableEasterEgg).toBe(true);
  });

  it('dismissing the maintenance banner is per account, not per server', () => {
    let state = signIn(loaded(), 'a1', 'u1', 's1', 1);
    state = signIn(state, 'a2', 'u2', 's2', 2);
    state = sessionReducer(state, {
      type: 'account-settings-updated',
      accountID: 'a1',
      patch: {dismissMinAccessWarning: true},
    });
    expect(state.accounts.find(a => a.accountID === 'a1')?.dismissMinAccessWarning).toBe(true);
    // Same server, other account: still shown.
    expect(state.accounts.find(a => a.accountID === 'a2')?.dismissMinAccessWarning).toBe(false);
    expect(state.serverProfiles).toEqual([]);
  });

  it('upserts server profiles', () => {
    let state = loaded();
    state = sessionReducer(state, {
      type: 'server-profile-updated',
      serverUrl: SERVER,
      patch: {cruiseLength: 8},
      now: t(1),
    });
    state = sessionReducer(state, {
      type: 'server-profile-updated',
      serverUrl: SERVER,
      patch: {portTimeZoneID: 'UTC'},
      now: t(2),
    });
    expect(state.serverProfiles).toHaveLength(1);
    expect(state.serverProfiles[0]).toMatchObject({cruiseLength: 8, portTimeZoneID: 'UTC', updatedAt: t(2)});
  });
});

describe('getAccountListEntries', () => {
  it('lists accounts and anonymous sessions together, oldest first', () => {
    let state = sessionReducer(loaded(), {
      type: 'switched-to-server',
      serverUrl: OTHER_SERVER,
      newSessionID: 'anon-other',
      now: t(1),
    });
    state = sessionReducer(state, {
      type: 'account-signed-in',
      account: {...makeAccount('a1', 'u1'), createdAt: t(2)},
      token: token('u1'),
      newSessionID: 's1',
      now: t(2),
    });
    state = sessionReducer(state, {type: 'switched-to-server', serverUrl: SERVER, newSessionID: 'anon', now: t(3)});
    const entries = getAccountListEntries(state.accounts, state.sessions);
    expect(entries.map(e => `${e.kind}:${e.key}`)).toEqual(['anonymous:anon-other', 'account:a1', 'anonymous:anon']);
  });
});

describe('boarding', () => {
  const PREREG = 'https://start.twitarr.com';

  /**
   * A device in pre-registration: an anonymous session and a signed-in account on the
   * pre-registration server, plus an unrelated account on another server.
   */
  const preRegistered = (): SessionState => {
    let state = sessionReducer(loaded(), {
      type: 'switched-to-server',
      serverUrl: PREREG,
      newSessionID: 'pre-anon',
      now: t(1),
    });
    state = signIn(state, 'other', 'u9', 's-other', 2, OTHER_SERVER);
    state = sessionReducer(state, {
      type: 'account-signed-in',
      account: makeAccount('pre', 'u1', PREREG),
      token: token('u1'),
      newSessionID: 'pre-s',
      now: t(3),
    });
    state = sessionReducer(state, {
      type: 'server-profile-updated',
      serverUrl: PREREG,
      patch: {cruiseLength: 7},
      now: t(4),
    });
    return sessionReducer(state, {
      type: 'notifications-updated',
      accountID: 'pre',
      patch: {backgroundNotifications: false, pushNotifications: {forumMention: false}},
    });
  };

  it('signing in deletes everything on the pre-registration server and carries its notification settings over', () => {
    const before = preRegistered();
    const state = sessionReducer(before, {
      type: 'account-signed-in',
      account: makeAccount('ship', 'u2'),
      token: token('u2'),
      newSessionID: 'ship-s',
      boardFromSessionID: 'pre-s',
      now: t(5),
    });
    expect(selectCurrentSession(state)).toMatchObject({sessionID: 'ship-s', serverUrl: SERVER, accountID: 'ship'});
    expect(state.accounts.map(a => a.accountID)).toEqual(['ship', 'other']);
    expect(state.sessions.map(s => s.sessionID).sort()).toEqual(['s-other', 'ship-s']);
    expect(state.tokens.pre).toBeUndefined();
    expect(state.serverProfiles.find(p => p.serverUrl === PREREG)).toBeUndefined();
    expect(state.accounts.find(a => a.accountID === 'ship')?.notifications).toBe(
      before.accounts.find(a => a.accountID === 'pre')?.notifications,
    );
    expect(state.tokens.other).toEqual(token('u9'));
  });

  it('proceeding without an account also deletes the pre-registration server', () => {
    const state = sessionReducer(preRegistered(), {
      type: 'switched-to-server',
      serverUrl: SERVER,
      newSessionID: 'ship-anon',
      boardFromSessionID: 'pre-s',
      now: t(5),
    });
    expect(selectCurrentSession(state)).toMatchObject({sessionID: 'ship-anon', serverUrl: SERVER, accountID: null});
    expect(state.accounts.map(a => a.accountID)).toEqual(['other']);
    expect(state.sessions.some(s => s.serverUrl === PREREG)).toBe(false);
  });

  it('does not delete the server it is boarding onto', () => {
    const before = preRegistered();
    const state = sessionReducer(before, {
      type: 'account-signed-in',
      account: makeAccount('pre2', 'u3', PREREG),
      token: token('u3'),
      newSessionID: 'pre2-s',
      boardFromSessionID: 'pre-s',
      now: t(5),
    });
    expect(state.accounts.map(a => a.accountID).sort()).toEqual(['other', 'pre', 'pre2']);
    expect(state.sessions).toHaveLength(before.sessions.length + 1);
  });

  it('removes the retired tokens and cache files from storage', async () => {
    mockAsyncStore.clear();
    mockSecureStore.clear();
    mockRemovedCacheKeys.length = 0;
    const store = new SessionStore();
    const seeded = preRegistered();
    store.dispatch({
      type: 'loaded',
      accounts: seeded.accounts,
      sessions: seeded.sessions,
      serverProfiles: seeded.serverProfiles,
      tokens: seeded.tokens,
      lastSessionID: seeded.currentSessionID,
    });
    // A load writes nothing, so put the seeded state on disk the way a previous run would have.
    await persistSessionState(null, store.getState());
    expect(mockSecureStore.has('ACCOUNT_TOKEN_V1_pre')).toBe(true);
    store.dispatch({
      type: 'account-signed-in',
      account: makeAccount('ship', 'u2'),
      token: token('u2'),
      newSessionID: 'ship-s',
      boardFromSessionID: 'pre-s',
      now: t(5),
    });
    await store.flush();
    expect(mockSecureStore.has('ACCOUNT_TOKEN_V1_pre')).toBe(false);
    expect(mockSecureStore.has('ACCOUNT_TOKEN_V1_ship')).toBe(true);
    expect(mockRemovedCacheKeys.sort()).toEqual(['query-cache-pre-anon', 'query-cache-pre-s']);
    expect(mockSecureStore.get('LAST_SESSION_ID_V1')).toBe('ship-s');
  });
});

describe('session persistence', () => {
  beforeEach(() => {
    mockAsyncStore.clear();
    mockSecureStore.clear();
    mockRemovedCacheKeys.length = 0;
    mockRemovedDraftSessions.length = 0;
    mockRemovedOutboxSessions.length = 0;
  });

  const seed = async () => {
    const store = new SessionStore();
    store.dispatch({
      type: 'loaded',
      accounts: [],
      sessions: [],
      serverProfiles: [],
      tokens: {},
      lastSessionID: null,
    });
    store.dispatch({
      type: 'account-signed-in',
      account: makeAccount('a1', 'u1'),
      token: token('u1'),
      newSessionID: 's1',
      now: t(1),
    });
    store.dispatch({
      type: 'account-signed-in',
      account: makeAccount('a2', 'u2'),
      token: token('u2'),
      newSessionID: 's2',
      now: t(2),
    });
    await store.flush();
    return store;
  };

  it('writes each token to its own key, plus the metadata and the last session pointer', async () => {
    await seed();
    expect(JSON.parse(mockSecureStore.get('ACCOUNT_TOKEN_V1_a1') ?? 'null')).toEqual(token('u1'));
    expect(JSON.parse(mockSecureStore.get('ACCOUNT_TOKEN_V1_a2') ?? 'null')).toEqual(token('u2'));
    expect(mockSecureStore.get('LAST_SESSION_ID_V1')).toBe('s2');
    const loadedBack = await SessionStorage.loadAll();
    expect(loadedBack?.accounts.map(a => a.accountID)).toEqual(['a2', 'a1']);
    expect(loadedBack?.sessions.map(s => s.sessionID)).toEqual(['s1', 's2']);
    expect(Object.keys(loadedBack?.tokens ?? {}).sort()).toEqual(['a1', 'a2']);
    expect(loadedBack?.accounts.every(a => a.notifications.backgroundNotifications)).toBe(true);
  });

  it('removing an account deletes its token and cache file', async () => {
    const store = await seed();
    store.dispatch({type: 'account-removed', accountID: 'a1', newSessionID: 'anon', now: t(3)});
    await store.flush();
    expect(mockSecureStore.has('ACCOUNT_TOKEN_V1_a1')).toBe(false);
    expect(mockRemovedCacheKeys).toEqual(['query-cache-s1']);
    expect(mockRemovedDraftSessions).toEqual(['s1']);
    expect(mockRemovedOutboxSessions).toEqual(['s1']);
    expect(mockSecureStore.has('ACCOUNT_TOKEN_V1_a2')).toBe(true);
  });

  it('signing out deletes the token and clears the cache but keeps the account row', async () => {
    const store = await seed();
    store.dispatch({type: 'account-signed-out', accountID: 'a1', newSessionID: 'anon', now: t(3)});
    await store.flush();
    expect(mockSecureStore.has('ACCOUNT_TOKEN_V1_a1')).toBe(false);
    expect(mockRemovedCacheKeys).toEqual(['query-cache-s1']);
    expect(mockRemovedDraftSessions).toEqual(['s1']);
    expect(mockRemovedOutboxSessions).toEqual(['s1']);
    const loadedBack = await SessionStorage.loadAll();
    expect(loadedBack?.accounts.find(a => a.accountID === 'a1')?.status).toBe('signedOut');
  });

  it('stores and reads an account Sched API key; a blank key deletes it', async () => {
    await SessionStorage.setSchedApiKeyForAccount('a1', '  abc123  ');
    expect(mockSecureStore.get('ACCOUNT_SCHED_API_KEY_V1_a1')).toBe('abc123');
    expect(await SessionStorage.getSchedApiKeyForAccount('a1')).toBe('abc123');
    expect(await SessionStorage.getSchedApiKeyForAccount('a2')).toBeNull();
    await SessionStorage.setSchedApiKeyForAccount('a1', '   ');
    expect(mockSecureStore.has('ACCOUNT_SCHED_API_KEY_V1_a1')).toBe(false);
  });

  it('signing out or removing an account deletes its Sched API key and leaves other accounts alone', async () => {
    const store = await seed();
    await SessionStorage.setSchedApiKeyForAccount('a1', 'key-one');
    await SessionStorage.setSchedApiKeyForAccount('a2', 'key-two');
    store.dispatch({type: 'account-signed-out', accountID: 'a1', newSessionID: 'anon', now: t(3)});
    await store.flush();
    expect(mockSecureStore.has('ACCOUNT_SCHED_API_KEY_V1_a1')).toBe(false);
    expect(mockSecureStore.get('ACCOUNT_SCHED_API_KEY_V1_a2')).toBe('key-two');
    store.dispatch({type: 'account-removed', accountID: 'a2', newSessionID: 'anon', now: t(4)});
    await store.flush();
    expect(mockSecureStore.has('ACCOUNT_SCHED_API_KEY_V1_a2')).toBe(false);
  });

  it('keeps the Sched API key when only the server profile changes', async () => {
    const store = await seed();
    await SessionStorage.setSchedApiKeyForAccount('a2', 'key-two');
    store.dispatch({
      type: 'server-profile-updated',
      serverUrl: SERVER,
      patch: {schedBaseUrl: 'https://example.sched.com'},
      sourceSessionID: 's2',
      now: t(3),
    });
    await store.flush();
    expect(mockSecureStore.get('ACCOUNT_SCHED_API_KEY_V1_a2')).toBe('key-two');
  });

  it('writes nothing for an ignored action', async () => {
    const store = await seed();
    const before = new Map(mockAsyncStore);
    store.dispatch({
      type: 'account-revoked',
      accountID: 'a1',
      sourceSessionID: 's1',
      newSessionID: 'anon',
      now: t(3),
    });
    await store.flush();
    expect(mockAsyncStore).toEqual(before);
    expect(mockSecureStore.has('ACCOUNT_TOKEN_V1_a1')).toBe(true);
  });

  it('persistSessionState with no previous state writes everything', async () => {
    const state = signIn(loaded(), 'a1', 'u1', 's1', 1);
    await persistSessionState(null, state);
    expect(mockAsyncStore.get('ACCOUNTS_V2')).toBeDefined();
    expect(mockAsyncStore.get('SESSIONS_V3')).toBeDefined();
    expect(mockSecureStore.get('ACCOUNT_TOKEN_V1_a1')).toBeDefined();
  });
});

describe('boarding without an account', () => {
  it('discards the pre-registration account notification settings; a later sign-in starts from the defaults', () => {
    let state = sessionReducer(loaded(), {
      type: 'switched-to-server',
      serverUrl: 'https://start.twitarr.com',
      newSessionID: 'pre-anon',
      now: t(1),
    });
    state = signIn(state, 'pre', 'u1', 'pre-s', 2, 'https://start.twitarr.com');
    state = sessionReducer(state, {
      type: 'notifications-updated',
      accountID: 'pre',
      patch: {backgroundNotifications: false},
    });
    state = sessionReducer(state, {
      type: 'switched-to-server',
      serverUrl: SERVER,
      newSessionID: 'ship-anon',
      boardFromSessionID: 'pre-s',
      now: t(3),
    });
    state = signIn(state, 'ship', 'u2', 'ship-s', 4);
    expect(state.accounts.map(a => a.accountID)).toEqual(['ship']);
    expect(state.accounts[0].notifications).toEqual(defaultAccountNotifications());
  });
});

describe('stale server profile writes', () => {
  it('drops a write whose source session is no longer current', () => {
    let state = signIn(loaded(), 'a1', 'u1', 's1', 1);
    state = signIn(state, 'a2', 'u2', 's2', 2, OTHER_SERVER);
    const after = sessionReducer(state, {
      type: 'server-profile-updated',
      serverUrl: SERVER,
      patch: {cruiseLength: 3},
      sourceSessionID: 's1',
      now: t(3),
    });
    expect(after).toBe(state);
  });
});

describe('adding an account without switching', () => {
  const addWithoutSwitch = (state: SessionState, id: string, userID: string, sessionID: string, now: number) =>
    sessionReducer(state, {
      type: 'account-signed-in',
      account: makeAccount(id, userID),
      token: token(userID),
      newSessionID: sessionID,
      activate: false,
      now: t(now),
    });

  it('stores the account, token and session but leaves the current session alone', () => {
    const base = signIn(loaded(), 'a1', 'u1', 's1', 1);
    const state = addWithoutSwitch(base, 'a2', 'u2', 's2', 2);
    expect(state.accounts.map(a => a.accountID).sort()).toEqual(['a1', 'a2']);
    expect(state.tokens.a2).toEqual(token('u2'));
    expect(state.sessions.map(s => s.sessionID).sort()).toEqual(['s1', 's2']);
    expect(state.currentSessionID).toBe('s1');
    expect(selectCurrentSession(state)?.accountID).toBe('a1');
  });

  it('does not remove an anonymous current session on the same server', () => {
    const anon = sessionReducer(loaded(), {
      type: 'switched-to-server',
      serverUrl: SERVER,
      newSessionID: 'anon',
      now: t(1),
    });
    const state = addWithoutSwitch(anon, 'a2', 'u2', 's2', 2);
    expect(state.currentSessionID).toBe('anon');
    expect(state.sessions.map(s => s.sessionID).sort()).toEqual(['anon', 's2']);
    expect(state.accounts).toHaveLength(1);
  });

  it('re-adding an existing account keeps its accountID and settings', () => {
    let state = signIn(loaded(), 'a1', 'u1', 's1', 1);
    state = sessionReducer(state, {type: 'account-settings-updated', accountID: 'a1', patch: {enableEasterEgg: true}});
    state = addWithoutSwitch(state, 'fresh-id', 'u1', 'fresh-session', 2);
    expect(state.accounts).toHaveLength(1);
    expect(state.accounts[0]).toMatchObject({accountID: 'a1', enableEasterEgg: true});
    expect(state.sessions).toHaveLength(1);
    expect(state.currentSessionID).toBe('s1');
  });

  it('writes the token to secure storage and does not move the last session pointer', async () => {
    mockAsyncStore.clear();
    mockSecureStore.clear();
    const store = new SessionStore();
    store.dispatch({type: 'loaded', accounts: [], sessions: [], serverProfiles: [], tokens: {}, lastSessionID: null});
    store.dispatch({
      type: 'account-signed-in',
      account: makeAccount('a1', 'u1'),
      token: token('u1'),
      newSessionID: 's1',
      now: t(1),
    });
    store.dispatch({
      type: 'account-signed-in',
      account: makeAccount('a2', 'u2'),
      token: token('u2'),
      newSessionID: 's2',
      activate: false,
      now: t(2),
    });
    await store.flush();
    expect(mockSecureStore.has('ACCOUNT_TOKEN_V1_a2')).toBe(true);
    expect(mockSecureStore.get('LAST_SESSION_ID_V1')).toBe('s1');
  });
});
