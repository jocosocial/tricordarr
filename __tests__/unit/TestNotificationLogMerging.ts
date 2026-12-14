import {getCoverageStart, mergeNotificationLog} from '#src/Libraries/NotificationLog/merging';
import type {NotificationLogEntry} from '#src/Libraries/NotificationLog/types';
import type {NotificationLogData} from '#src/Structs/ControllerStructs';

const NOW = Date.parse('2026-12-14T12:00:00.000Z');
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const ago = (ms: number) => new Date(NOW - ms);

const makeLocal = (overrides: Partial<NotificationLogEntry> = {}): NotificationLogEntry => ({
  timestamp: ago(HOUR),
  type: 'seamailUnreadMsg',
  contentID: '1',
  info: 'New message',
  source: 'app',
  raw: '{}',
  accountID: 'acct-1',
  ...overrides,
});

const makeServer = (
  id: string,
  createdAt: Date,
  overrides: Partial<NotificationLogData> = {},
): NotificationLogData => ({
  id,
  type: {seamailUnreadMsg: {}},
  info: 'New message',
  contentID: '1',
  createdAt: createdAt.toISOString(),
  ...overrides,
});

const options = {currentAccountID: 'acct-1', serverLoadedAt: NOW, now: NOW};

describe('getCoverageStart', () => {
  it('is the oldest local entry of the account when that is the latest bound', () => {
    const local = [makeLocal({timestamp: ago(3 * DAY)}), makeLocal({timestamp: ago(HOUR)})];
    expect(getCoverageStart(local, 'acct-1', undefined, NOW)).toBe(NOW - 3 * DAY);
  });

  it('is bounded by the retention cutoff', () => {
    const local = [makeLocal({timestamp: ago(30 * DAY)})];
    expect(getCoverageStart(local, 'acct-1', undefined, NOW)).toBe(NOW - 7 * DAY);
  });

  it('is bounded by the last clear', () => {
    const local = [makeLocal({timestamp: ago(3 * DAY)})];
    expect(getCoverageStart(local, 'acct-1', NOW - 2 * DAY, NOW)).toBe(NOW - 2 * DAY);
  });

  it('is undefined when the account has no local entries', () => {
    expect(getCoverageStart([makeLocal({accountID: 'acct-2'})], 'acct-1', undefined, NOW)).toBeUndefined();
    expect(getCoverageStart([], 'acct-1', undefined, NOW)).toBeUndefined();
  });
});

describe('mergeNotificationLog', () => {
  it('matches a local entry to its server entry by notificationID', () => {
    const local = [makeLocal({notificationID: 'n1'})];
    const server = [makeServer('n1', ago(HOUR))];
    const merged = mergeNotificationLog(local, server, options);
    expect(merged).toHaveLength(1);
    expect(merged[0].status).toBe('matched');
    expect(merged[0].local).toBe(local[0]);
    expect(merged[0].server).toBe(server[0]);
  });

  it('flags a server entry inside the coverage span with no local match as missed', () => {
    const local = [makeLocal({timestamp: ago(3 * HOUR), notificationID: 'n1'})];
    const server = [makeServer('n2', ago(HOUR)), makeServer('n1', ago(3 * HOUR))];
    const merged = mergeNotificationLog(local, server, options);
    expect(merged.find(item => item.key === 'n2')?.status).toBe('missed');
  });

  it('does not flag a server entry from before the device was recording', () => {
    const local = [makeLocal({timestamp: ago(3 * HOUR), notificationID: 'n1'})];
    const server = [makeServer('n1', ago(3 * HOUR)), makeServer('old', ago(2 * DAY))];
    const merged = mergeNotificationLog(local, server, options);
    expect(merged.find(item => item.key === 'old')?.status).toBe('serverHistory');
  });

  it('does not flag server entries from before the last clear', () => {
    const local = [makeLocal({timestamp: ago(HOUR), notificationID: 'n1'})];
    const server = [makeServer('n1', ago(HOUR)), makeServer('cleared', ago(5 * HOUR))];
    const merged = mergeNotificationLog(local, server, {...options, clearedAt: NOW - 2 * HOUR});
    expect(merged.find(item => item.key === 'cleared')?.status).toBe('serverHistory');
  });

  it('flags nothing as missed when the account has no local entries', () => {
    const merged = mergeNotificationLog([], [makeServer('n1', ago(HOUR))], options);
    expect(merged[0].status).toBe('serverHistory');
  });

  it('flags a local entry the loaded server pages lack as notOnServer', () => {
    const local = [makeLocal({timestamp: ago(HOUR), notificationID: 'ghost'})];
    const server = [makeServer('n1', ago(2 * HOUR))];
    const merged = mergeNotificationLog(local, server, options);
    expect(merged.find(item => item.local)?.status).toBe('notOnServer');
  });

  it('does not flag a local entry older than the oldest loaded server entry', () => {
    const local = [makeLocal({timestamp: ago(5 * HOUR), notificationID: 'ghost'})];
    const server = [makeServer('n1', ago(2 * HOUR))];
    const merged = mergeNotificationLog(local, server, options);
    expect(merged.find(item => item.local)?.status).toBe('localOnly');
  });

  it('does not flag a local entry newer than the last server fetch', () => {
    const local = [makeLocal({timestamp: ago(HOUR), notificationID: 'fresh'})];
    const server = [makeServer('n1', ago(2 * HOUR))];
    const merged = mergeNotificationLog(local, server, {...options, serverLoadedAt: NOW - 2 * HOUR});
    expect(merged.find(item => item.local)?.status).toBe('localOnly');
  });

  it('leaves other-account and ID-less local entries as localOnly', () => {
    const local = [
      makeLocal({accountID: 'acct-2', notificationID: 'other'}),
      makeLocal({timestamp: ago(2 * HOUR), notificationID: undefined}),
    ];
    const server = [makeServer('n1', ago(3 * HOUR))];
    const merged = mergeNotificationLog(local, server, options);
    expect(merged.filter(item => item.local).map(item => item.status)).toEqual(['localOnly', 'localOnly']);
  });

  it('treats an entry with no account as the current account', () => {
    const local = [makeLocal({accountID: undefined, notificationID: 'n1'})];
    const merged = mergeNotificationLog(local, [makeServer('n1', ago(HOUR))], options);
    expect(merged[0].status).toBe('matched');
  });

  it('does not match another account local entry to a server entry', () => {
    const local = [makeLocal({accountID: 'acct-2', notificationID: 'n1'})];
    const merged = mergeNotificationLog(local, [makeServer('n1', ago(HOUR))], options);
    expect(merged).toHaveLength(2);
  });

  it('returns rows newest first', () => {
    const local = [makeLocal({timestamp: ago(2 * HOUR), notificationID: 'n1'})];
    const server = [makeServer('n3', ago(HOUR)), makeServer('n1', ago(2 * HOUR)), makeServer('n0', ago(3 * HOUR))];
    const merged = mergeNotificationLog(local, server, options);
    expect(merged.map(item => item.timestamp.getTime())).toEqual(
      [...merged.map(item => item.timestamp.getTime())].sort((a, b) => b - a),
    );
  });

  it('reads the type of a server-only entry from its type object', () => {
    const local = [makeLocal({timestamp: ago(3 * HOUR)})];
    const server = [makeServer('n1', ago(HOUR), {type: {forumMention: {}}})];
    const merged = mergeNotificationLog(local, server, options);
    expect(merged.find(item => item.key === 'n1')?.type).toBe('forumMention');
  });
});
