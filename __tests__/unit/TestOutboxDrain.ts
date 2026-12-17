/**
 * The outbox drain decides what a failed send means and sends queued items in order. The file system is
 * mocked in memory so the tests can look at what was on disk at the moment a request went out.
 */
const mockFiles = new Map<string, string>();

jest.mock('expo-file-system', () => {
  const join = (parts: unknown[]) =>
    parts.map(part => (typeof part === 'string' ? part : (part as {uri: string}).uri)).join('/');
  class MockFile {
    uri: string;
    constructor(...parts: unknown[]) {
      this.uri = join(parts);
    }
    get exists() {
      return mockFiles.has(this.uri);
    }
    async write(content: string) {
      mockFiles.set(this.uri, content);
    }
    async text() {
      return mockFiles.get(this.uri) ?? '';
    }
    async move(destination: MockFile) {
      mockFiles.set(destination.uri, mockFiles.get(this.uri) ?? '');
      mockFiles.delete(this.uri);
    }
    delete() {
      mockFiles.delete(this.uri);
    }
  }
  return {File: MockFile, Paths: {document: 'document'}};
});

jest.mock('#src/Libraries/Logger', () => ({
  createLogger: () => ({debug: jest.fn(), info: jest.fn(), warn: jest.fn(), error: jest.fn()}),
}));

import {AxiosError, AxiosHeaders, type AxiosResponse} from 'axios';

import {FezType} from '#src/Enums/FezType';
import {
  classifySendError,
  drainOutbox,
  getFailurePatch,
  getNextAttemptDelayMs,
  getNextAttemptTime,
  getSendableItems,
  OUTBOX_MAX_SERVER_ERRORS,
  type OutboxSendFailureInfo,
} from '#src/Libraries/Outbox/OutboxDrain';
import type {OutboxItem} from '#src/Libraries/Outbox/OutboxSchema';
import {OutboxStore} from '#src/Libraries/Outbox/OutboxStore';

const SESSION = 'session-a';
const NOW = Date.parse('2027-03-01T12:00:00.000Z');
const PAST = '2027-03-01T11:59:00.000Z';
const FUTURE = '2027-03-01T12:01:00.000Z';
const LATER = '2027-03-01T12:05:00.000Z';
const now = () => NOW;

/** A valid outbox item, with any fields replaced. */
const makeItem = (overrides: Partial<OutboxItem> = {}): OutboxItem => ({
  id: 'item-1',
  kind: 'personalEventCreate',
  state: 'queued',
  idempotencyKey: 'key-1',
  attempts: 0,
  transientFailures: 0,
  serverErrors: 0,
  outcomeUnknown: false,
  createdAt: '2027-03-01T10:00:00.000Z',
  updatedAt: '2027-03-01T10:00:00.000Z',
  body: {
    fezType: FezType.personalEvent,
    title: 'Dinner',
    info: 'With friends',
    minCapacity: 0,
    maxCapacity: 0,
    initialUsers: [],
  },
  users: [],
  ...overrides,
});

/** An Axios error carrying a response with this status. */
const makeHttpError = (status: number, data: unknown = undefined, headers: Record<string, string> = {}) => {
  const response = {
    status,
    statusText: '',
    headers: new AxiosHeaders(headers),
    config: {headers: new AxiosHeaders()},
    data,
  } as AxiosResponse;
  return new AxiosError(
    `Request failed with status code ${status}`,
    AxiosError.ERR_BAD_RESPONSE,
    undefined,
    {},
    response,
  );
};

/** An Axios error with no response: the request never got an answer. */
const makeNetworkError = () => new AxiosError('Network Error', AxiosError.ERR_NETWORK, undefined, {});

const makeTimeoutError = () => new AxiosError('timeout of 10000ms exceeded', AxiosError.ECONNABORTED, undefined, {});

/** The items in the session's file, exactly as stored. */
const readDisk = (): OutboxItem[] => {
  const raw = mockFiles.get(`document/outbox-${SESSION}.json`);
  return raw === undefined ? [] : (JSON.parse(raw) as {items: OutboxItem[]}).items;
};

const info = (overrides: Partial<OutboxSendFailureInfo> & Pick<OutboxSendFailureInfo, 'failure'>) => ({
  reason: 'because',
  ...overrides,
});

beforeEach(() => {
  mockFiles.clear();
  OutboxStore.reset();
});

describe('classifySendError', () => {
  it('retries a network error and a timeout, which have no response', () => {
    expect(classifySendError(makeNetworkError())).toEqual({
      failure: 'retry',
      status: undefined,
      reason: 'Network Error',
    });
    expect(classifySendError(makeTimeoutError())).toEqual({
      failure: 'retry',
      status: undefined,
      reason: 'timeout of 10000ms exceeded',
    });
  });

  it.each([500, 502, 503, 504])('retries a %i and reports its status', status => {
    expect(classifySendError(makeHttpError(status))).toMatchObject({failure: 'retry', status});
  });

  it('treats a 401 as auth', () => {
    expect(classifySendError(makeHttpError(401))).toMatchObject({failure: 'auth', status: 401});
  });

  it('treats a 429 as rateLimited and reads the retry-after header', () => {
    expect(classifySendError(makeHttpError(429, undefined, {'retry-after': '90'}))).toMatchObject({
      failure: 'rateLimited',
      status: 429,
      retryAfterSeconds: 90,
    });
  });

  it('resolves a retry-after HTTP date against the given time', () => {
    const error = makeHttpError(429, undefined, {'retry-after': 'Mon, 01 Mar 2027 12:02:00 GMT'});
    expect(classifySendError(error, NOW).retryAfterSeconds).toBe(120);
  });

  it('leaves retryAfterSeconds undefined when a 429 has no header', () => {
    const result = classifySendError(makeHttpError(429));
    expect(result.failure).toBe('rateLimited');
    expect(result.retryAfterSeconds).toBeUndefined();
  });

  it('treats a 409 as conflict', () => {
    expect(classifySendError(makeHttpError(409))).toMatchObject({failure: 'conflict', status: 409});
  });

  it.each([400, 403, 404, 413, 422])('treats a %i as rejected', status => {
    expect(classifySendError(makeHttpError(status))).toMatchObject({failure: 'rejected', status});
  });

  it('uses the reason in the response body when there is one', () => {
    const body = {error: true, status: 400, reason: 'Title is too long.'};
    expect(classifySendError(makeHttpError(400, body)).reason).toBe('Title is too long.');
    expect(classifySendError(makeHttpError(503, {...body, reason: 'Down for maintenance.'})).reason).toBe(
      'Down for maintenance.',
    );
  });

  it('falls back to the error message when the body has no reason', () => {
    expect(classifySendError(makeHttpError(400)).reason).toBe('Request failed with status code 400');
    expect(classifySendError(makeHttpError(400, {error: true})).reason).toBe('Request failed with status code 400');
    expect(classifySendError(makeHttpError(400, {reason: ''})).reason).toBe('Request failed with status code 400');
    expect(classifySendError(makeHttpError(502, '<html>Bad Gateway</html>')).reason).toBe(
      'Request failed with status code 502',
    );
  });

  it('retries an error that did not come from Axios', () => {
    expect(classifySendError(new Error('boom'))).toEqual({failure: 'retry', status: undefined, reason: 'boom'});
    expect(classifySendError('just a string')).toEqual({failure: 'retry', status: undefined, reason: 'just a string'});
    expect(classifySendError(undefined).failure).toBe('retry');
  });
});

describe('getNextAttemptDelayMs', () => {
  it.each([
    [1, 15_000],
    [2, 30_000],
    [3, 60_000],
    [4, 120_000],
    [5, 300_000],
    [6, 300_000],
    [50, 300_000],
  ])('after %i failures waits exactly %i ms at the middle of the spread', (failures, expected) => {
    expect(getNextAttemptDelayMs(failures, 0.5)).toBe(expected);
  });

  it('treats zero failures like one', () => {
    expect(getNextAttemptDelayMs(0, 0.5)).toBe(15_000);
    expect(getNextAttemptDelayMs(0, 0)).toBe(getNextAttemptDelayMs(1, 0));
  });

  it.each([
    [1, 15_000],
    [2, 30_000],
    [3, 60_000],
    [4, 120_000],
    [5, 300_000],
    [9, 300_000],
  ])('after %i failures stays within 20%% of %i ms at both ends of the spread', (failures, base) => {
    const lowest = getNextAttemptDelayMs(failures, 0);
    const highest = getNextAttemptDelayMs(failures, 0.999999);
    expect(lowest).toBe(base * 0.8);
    expect(highest).toBeLessThanOrEqual(base * 1.2);
    expect(highest).toBeGreaterThan(base * 1.19);
    expect(lowest).toBeLessThan(highest);
  });

  it('stays inside the spread with the default random source', () => {
    for (let i = 0; i < 50; i += 1) {
      const delay = getNextAttemptDelayMs(1);
      expect(delay).toBeGreaterThanOrEqual(12_000);
      expect(delay).toBeLessThanOrEqual(18_000);
    }
  });
});

describe('getSendableItems', () => {
  it('returns only queued items', () => {
    const items = [
      makeItem({id: 'queued', state: 'queued'}),
      makeItem({id: 'sending', state: 'sending'}),
      makeItem({id: 'draft', state: 'draft'}),
      makeItem({id: 'review', state: 'needsReview'}),
    ];
    expect(getSendableItems(items, new Set(), NOW).map(item => item.id)).toEqual(['queued']);
  });

  it('skips items open in a form', () => {
    const items = [makeItem({id: 'a'}), makeItem({id: 'b'}), makeItem({id: 'c'})];
    expect(getSendableItems(items, new Set(['b']), NOW).map(item => item.id)).toEqual(['a', 'c']);
  });

  it('skips items still waiting out a delay and includes ones whose time has come', () => {
    const items = [
      makeItem({id: 'no-delay'}),
      makeItem({id: 'future', nextAttemptAt: FUTURE}),
      makeItem({id: 'past', nextAttemptAt: PAST}),
      makeItem({id: 'exactly-now', nextAttemptAt: new Date(NOW).toISOString()}),
    ];
    expect(getSendableItems(items, new Set(), NOW).map(item => item.id)).toEqual(['no-delay', 'past', 'exactly-now']);
  });

  it('keeps the order it was given and is empty for an empty outbox', () => {
    const items = [makeItem({id: 'first'}), makeItem({id: 'second'}), makeItem({id: 'third'})];
    expect(getSendableItems(items, new Set(), NOW).map(item => item.id)).toEqual(['first', 'second', 'third']);
    expect(getSendableItems([], new Set(), NOW)).toEqual([]);
  });
});

describe('getNextAttemptTime', () => {
  it('is the earliest wait among queued items', () => {
    const items = [
      makeItem({id: 'later', nextAttemptAt: LATER}),
      makeItem({id: 'sooner', nextAttemptAt: FUTURE}),
      makeItem({id: 'no-delay'}),
    ];
    expect(getNextAttemptTime(items, new Set(), 0)).toBe(Date.parse(FUTURE));
  });

  it('ignores items that are not queued', () => {
    const items = [
      makeItem({id: 'draft', state: 'draft', nextAttemptAt: FUTURE}),
      makeItem({id: 'review', state: 'needsReview', nextAttemptAt: FUTURE}),
      makeItem({id: 'sending', state: 'sending', nextAttemptAt: FUTURE}),
      makeItem({id: 'queued', nextAttemptAt: LATER}),
    ];
    expect(getNextAttemptTime(items, new Set(), 0)).toBe(Date.parse(LATER));
  });

  it('is undefined when nothing queued is waiting', () => {
    expect(getNextAttemptTime([], new Set(), 0)).toBeUndefined();
    expect(getNextAttemptTime([makeItem()], new Set(), 0)).toBeUndefined();
    expect(getNextAttemptTime([makeItem({state: 'draft', nextAttemptAt: FUTURE})], new Set(), 0)).toBeUndefined();
  });
});

describe('getFailurePatch', () => {
  const at = new Date(NOW).toISOString();

  it.each([true, false])('rejected moves to needsReview and keeps a prior outcomeUnknown of %s', outcomeUnknown => {
    const before = makeItem({outcomeUnknown, nextAttemptAt: PAST});
    const patch = getFailurePatch(before, info({failure: 'rejected', status: 400, reason: 'Too long.'}), NOW);
    expect(patch).toEqual({
      state: 'needsReview',
      outcomeUnknown,
      lastError: {kind: 'rejected', status: 400, reason: 'Too long.', at},
      nextAttemptAt: undefined,
    });
  });

  it.each([true, false])('conflict moves to needsReview with the outcome known, from a prior %s', outcomeUnknown => {
    const before = makeItem({outcomeUnknown});
    const patch = getFailurePatch(before, info({failure: 'conflict', status: 409, reason: 'Already used.'}), NOW);
    expect(patch).toEqual({
      state: 'needsReview',
      outcomeUnknown: false,
      lastError: {kind: 'conflict', status: 409, reason: 'Already used.', at},
      nextAttemptAt: undefined,
    });
  });

  it.each([true, false])('auth keeps the item queued with a later attempt and a prior outcomeUnknown of %s', prior => {
    const patch = getFailurePatch(makeItem({outcomeUnknown: prior}), info({failure: 'auth', status: 401}), NOW);
    expect(patch.state).toBe('queued');
    expect(patch.outcomeUnknown).toBe(prior);
    expect(Date.parse(patch.nextAttemptAt ?? '')).toBeGreaterThan(NOW);
    expect(patch.transientFailures).toBeUndefined();
    expect(patch.serverErrors).toBeUndefined();
  });

  it.each([true, false])('rateLimited keeps the item queued and waits as long as the server asked (%s)', prior => {
    const before = makeItem({outcomeUnknown: prior});
    const patch = getFailurePatch(before, info({failure: 'rateLimited', status: 429, retryAfterSeconds: 120}), NOW);
    expect(patch.state).toBe('queued');
    expect(patch.outcomeUnknown).toBe(prior);
    expect(patch.nextAttemptAt).toBe(new Date(NOW + 120_000).toISOString());
    expect(patch.transientFailures).toBeUndefined();
  });

  it('rateLimited still waits when the server named no time', () => {
    const patch = getFailurePatch(makeItem(), info({failure: 'rateLimited', status: 429}), NOW);
    expect(patch.state).toBe('queued');
    expect(Date.parse(patch.nextAttemptAt ?? '')).toBeGreaterThan(NOW);
  });

  it('retry after a network error marks the outcome unknown, counts the failure and clears serverErrors', () => {
    const before = makeItem({outcomeUnknown: false, transientFailures: 1, serverErrors: 3});
    const patch = getFailurePatch(before, info({failure: 'retry', reason: 'Network Error'}), NOW, 0.5);
    expect(patch).toEqual({
      state: 'queued',
      outcomeUnknown: true,
      transientFailures: 2,
      serverErrors: 0,
      lastError: {kind: 'transient', status: undefined, reason: 'Network Error', at},
      nextAttemptAt: new Date(NOW + 30_000).toISOString(),
    });
  });

  it('retry after a 5XX also counts a server error', () => {
    const before = makeItem({transientFailures: 0, serverErrors: 0});
    const patch = getFailurePatch(before, info({failure: 'retry', status: 503}), NOW, 0.5);
    expect(patch).toMatchObject({
      state: 'queued',
      outcomeUnknown: true,
      transientFailures: 1,
      serverErrors: 1,
      lastError: {kind: 'transient', status: 503},
      nextAttemptAt: new Date(NOW + 15_000).toISOString(),
    });
  });

  it('retry delays grow with the failures in a row, up to the ceiling', () => {
    const delays = [0, 1, 2, 3, 4, 9].map(transientFailures => {
      const patch = getFailurePatch(makeItem({transientFailures}), info({failure: 'retry'}), NOW, 0.5);
      return Date.parse(patch.nextAttemptAt ?? '') - NOW;
    });
    expect(delays).toEqual([15_000, 30_000, 60_000, 120_000, 300_000, 300_000]);
  });

  it('the fifth 5XX in a row moves the item to needsReview with no further attempt', () => {
    expect(OUTBOX_MAX_SERVER_ERRORS).toBe(5);
    const fourth = getFailurePatch(
      makeItem({serverErrors: 3, transientFailures: 3}),
      info({failure: 'retry', status: 500}),
      NOW,
    );
    expect(fourth).toMatchObject({state: 'queued', serverErrors: 4});
    const fifth = getFailurePatch(
      makeItem({serverErrors: 4, transientFailures: 4, nextAttemptAt: PAST}),
      info({failure: 'retry', status: 500, reason: 'Internal Server Error'}),
      NOW,
    );
    expect(fifth).toEqual({
      state: 'needsReview',
      outcomeUnknown: true,
      transientFailures: 5,
      serverErrors: 5,
      lastError: {kind: 'transient', status: 500, reason: 'Internal Server Error', at},
      nextAttemptAt: undefined,
    });
  });

  it('network errors alone never move an item to needsReview', () => {
    const patch = getFailurePatch(makeItem({serverErrors: 4, transientFailures: 40}), info({failure: 'retry'}), NOW);
    expect(patch).toMatchObject({state: 'queued', serverErrors: 0, transientFailures: 41});
  });
});

describe('drainOutbox', () => {
  it('does nothing for an empty outbox', async () => {
    const send = jest.fn(async () => undefined);
    expect(await drainOutbox({sessionID: SESSION, send, now})).toEqual({sent: 0});
    expect(send).not.toHaveBeenCalled();
  });

  it('sends queued items oldest first, removes each and calls onSent', async () => {
    await OutboxStore.add(SESSION, makeItem({id: 'second', createdAt: '2027-03-01T10:01:00.000Z'}));
    await OutboxStore.add(SESSION, makeItem({id: 'third', createdAt: '2027-03-01T10:02:00.000Z'}));
    await OutboxStore.add(SESSION, makeItem({id: 'first', createdAt: '2027-03-01T10:00:00.000Z'}));
    const order: string[] = [];
    const send = jest.fn(async (item: OutboxItem) => {
      order.push(`send ${item.id}`);
    });
    const onSent = jest.fn((item: OutboxItem) => {
      order.push(`sent ${item.id} gone=${OutboxStore.get(SESSION, item.id) === undefined}`);
    });
    const result = await drainOutbox({sessionID: SESSION, send, onSent, now});
    expect(result).toEqual({sent: 3});
    expect(order).toEqual([
      'send first',
      'sent first gone=true',
      'send second',
      'sent second gone=true',
      'send third',
      'sent third gone=true',
    ]);
    expect(OutboxStore.getSnapshot(SESSION).items).toEqual([]);
    expect(readDisk()).toEqual([]);
  });

  it('reads the file itself when the session was not hydrated yet', async () => {
    await OutboxStore.add(SESSION, makeItem());
    OutboxStore.reset();
    const send = jest.fn(async () => undefined);
    expect(await drainOutbox({sessionID: SESSION, send, now})).toEqual({sent: 1});
    expect(send).toHaveBeenCalledTimes(1);
    expect(readDisk()).toEqual([]);
  });

  it('hands send the item with its idempotency key and body', async () => {
    const item = makeItem({idempotencyKey: 'key-9'});
    await OutboxStore.add(SESSION, item);
    const send = jest.fn(async (_item: OutboxItem) => undefined);
    await drainOutbox({sessionID: SESSION, send, now});
    expect(send.mock.calls[0][0]).toMatchObject({id: 'item-1', idempotencyKey: 'key-9', body: item.body});
  });

  it('has the item on disk as sending, with one more attempt and its outcome unknown, before send runs', async () => {
    await OutboxStore.add(SESSION, makeItem({attempts: 2, outcomeUnknown: false, nextAttemptAt: PAST}));
    let inMemory: OutboxItem | undefined;
    let onDisk: OutboxItem | undefined;
    const send = jest.fn(async (item: OutboxItem) => {
      inMemory = OutboxStore.get(SESSION, item.id);
      onDisk = readDisk().find(stored => stored.id === item.id);
    });
    await drainOutbox({sessionID: SESSION, send, now});
    expect(send).toHaveBeenCalledTimes(1);
    expect(onDisk).toMatchObject({state: 'sending', attempts: 3, outcomeUnknown: true});
    expect(onDisk?.nextAttemptAt).toBeUndefined();
    expect(inMemory).toMatchObject({state: 'sending', attempts: 3, outcomeUnknown: true});
  });

  it('an app killed mid-request finds the item queued with its outcome unknown on the next launch', async () => {
    await OutboxStore.add(SESSION, makeItem());
    let diskDuringSend = '';
    const send = jest.fn(async () => {
      diskDuringSend = mockFiles.get(`document/outbox-${SESSION}.json`) ?? '';
    });
    await drainOutbox({sessionID: SESSION, send, now});
    mockFiles.set(`document/outbox-${SESSION}.json`, diskDuringSend);
    OutboxStore.reset();
    await OutboxStore.hydrate(SESSION);
    expect(OutboxStore.get(SESSION, 'item-1')).toMatchObject({state: 'queued', outcomeUnknown: true, attempts: 1});
  });

  it('on a network error leaves the item queued with its outcome unknown and stops the pass', async () => {
    await OutboxStore.add(SESSION, makeItem({id: 'first', createdAt: '2027-03-01T10:00:00.000Z'}));
    const second = makeItem({id: 'second', createdAt: '2027-03-01T10:01:00.000Z'});
    await OutboxStore.add(SESSION, second);
    const send = jest.fn(async (_item: OutboxItem) => {
      throw makeNetworkError();
    });
    const onSent = jest.fn();
    const result = await drainOutbox({sessionID: SESSION, send, onSent, now});
    expect(result).toEqual({sent: 0, stoppedBy: 'retry'});
    expect(send).toHaveBeenCalledTimes(1);
    expect(send.mock.calls[0][0].id).toBe('first');
    expect(onSent).not.toHaveBeenCalled();
    const first = OutboxStore.get(SESSION, 'first');
    expect(first).toMatchObject({
      state: 'queued',
      outcomeUnknown: true,
      attempts: 1,
      transientFailures: 1,
      serverErrors: 0,
      lastError: {kind: 'transient', reason: 'Network Error'},
    });
    const delay = Date.parse(first?.nextAttemptAt ?? '') - NOW;
    expect(delay).toBeGreaterThanOrEqual(12_000);
    expect(delay).toBeLessThanOrEqual(18_000);
    expect(OutboxStore.get(SESSION, 'second')).toEqual(second);
    expect(readDisk().map(item => [item.id, item.state, item.outcomeUnknown])).toEqual([
      ['first', 'queued', true],
      ['second', 'queued', false],
    ]);
  });

  it('on a 5XX stops the pass and counts a server error', async () => {
    await OutboxStore.add(SESSION, makeItem({id: 'first', createdAt: '2027-03-01T10:00:00.000Z'}));
    await OutboxStore.add(SESSION, makeItem({id: 'second', createdAt: '2027-03-01T10:01:00.000Z'}));
    const send = jest.fn(async () => {
      throw makeHttpError(503);
    });
    expect(await drainOutbox({sessionID: SESSION, send, now})).toEqual({sent: 0, stoppedBy: 'retry'});
    expect(send).toHaveBeenCalledTimes(1);
    expect(OutboxStore.get(SESSION, 'first')).toMatchObject({state: 'queued', serverErrors: 1, outcomeUnknown: true});
  });

  it('gives up on an item after five 5XX answers in a row across passes', async () => {
    await OutboxStore.add(SESSION, makeItem());
    const send = jest.fn(async () => {
      throw makeHttpError(500);
    });
    let clock = NOW;
    for (let pass = 0; pass < OUTBOX_MAX_SERVER_ERRORS; pass += 1) {
      await drainOutbox({sessionID: SESSION, send, now: () => clock});
      clock += 10 * 60_000;
    }
    expect(send).toHaveBeenCalledTimes(5);
    expect(OutboxStore.get(SESSION, 'item-1')).toMatchObject({
      state: 'needsReview',
      outcomeUnknown: true,
      attempts: 5,
      serverErrors: 5,
    });
    await drainOutbox({sessionID: SESSION, send, now: () => clock});
    expect(send).toHaveBeenCalledTimes(5);
  });

  it('on a 400 moves that item to needsReview and carries on with the next', async () => {
    await OutboxStore.add(SESSION, makeItem({id: 'bad', createdAt: '2027-03-01T10:00:00.000Z'}));
    await OutboxStore.add(SESSION, makeItem({id: 'good', createdAt: '2027-03-01T10:01:00.000Z'}));
    const send = jest.fn(async (item: OutboxItem) => {
      if (item.id === 'bad') {
        throw makeHttpError(400, {error: true, status: 400, reason: 'Title is too long.'});
      }
    });
    const onSent = jest.fn();
    const result = await drainOutbox({sessionID: SESSION, send, onSent, now});
    expect(result).toEqual({sent: 1});
    expect(send.mock.calls.map(call => call[0].id)).toEqual(['bad', 'good']);
    expect(onSent).toHaveBeenCalledTimes(1);
    expect(OutboxStore.getSnapshot(SESSION).items.map(item => item.id)).toEqual(['bad']);
    const bad = OutboxStore.get(SESSION, 'bad');
    expect(bad).toMatchObject({
      state: 'needsReview',
      outcomeUnknown: false,
      attempts: 1,
      lastError: {kind: 'rejected', status: 400, reason: 'Title is too long.', at: new Date(NOW).toISOString()},
    });
    expect(bad?.nextAttemptAt).toBeUndefined();
    expect(readDisk()).toEqual([bad]);
  });

  it('a 400 does not vouch for an earlier attempt that never answered', async () => {
    await OutboxStore.add(SESSION, makeItem({outcomeUnknown: true, attempts: 1}));
    const send = jest.fn(async () => {
      throw makeHttpError(400);
    });
    await drainOutbox({sessionID: SESSION, send, now});
    expect(OutboxStore.get(SESSION, 'item-1')).toMatchObject({state: 'needsReview', outcomeUnknown: true});
  });

  it('on a 409 moves that item to needsReview with its outcome known and carries on', async () => {
    await OutboxStore.add(SESSION, makeItem({id: 'dup', outcomeUnknown: true, createdAt: '2027-03-01T10:00:00.000Z'}));
    await OutboxStore.add(SESSION, makeItem({id: 'good', createdAt: '2027-03-01T10:01:00.000Z'}));
    const send = jest.fn(async (item: OutboxItem) => {
      if (item.id === 'dup') {
        throw makeHttpError(409);
      }
    });
    expect(await drainOutbox({sessionID: SESSION, send, now})).toEqual({sent: 1});
    expect(OutboxStore.get(SESSION, 'dup')).toMatchObject({
      state: 'needsReview',
      outcomeUnknown: false,
      lastError: {kind: 'conflict', status: 409},
    });
  });

  it.each([
    [401, 'auth'],
    [429, 'rateLimited'],
  ] as const)('on a %i keeps the item queued for later and stops the pass', async (status, stoppedBy) => {
    await OutboxStore.add(SESSION, makeItem({id: 'first', createdAt: '2027-03-01T10:00:00.000Z'}));
    await OutboxStore.add(SESSION, makeItem({id: 'second', createdAt: '2027-03-01T10:01:00.000Z'}));
    const send = jest.fn(async () => {
      throw makeHttpError(status, undefined, {'retry-after': '120'});
    });
    expect(await drainOutbox({sessionID: SESSION, send, now})).toEqual({sent: 0, stoppedBy});
    expect(send).toHaveBeenCalledTimes(1);
    const first = OutboxStore.get(SESSION, 'first');
    expect(first).toMatchObject({state: 'queued', outcomeUnknown: false, transientFailures: 0});
    expect(Date.parse(first?.nextAttemptAt ?? '')).toBeGreaterThan(NOW);
    expect(OutboxStore.get(SESSION, 'second')?.state).toBe('queued');
  });

  it('a 429 waits as long as the retry-after header asks', async () => {
    await OutboxStore.add(SESSION, makeItem());
    const send = jest.fn(async () => {
      throw makeHttpError(429, undefined, {'retry-after': '120'});
    });
    await drainOutbox({sessionID: SESSION, send, now});
    expect(OutboxStore.get(SESSION, 'item-1')?.nextAttemptAt).toBe(new Date(NOW + 120_000).toISOString());
  });

  it('counts what was sent before the pass stopped', async () => {
    await OutboxStore.add(SESSION, makeItem({id: 'first', createdAt: '2027-03-01T10:00:00.000Z'}));
    await OutboxStore.add(SESSION, makeItem({id: 'second', createdAt: '2027-03-01T10:01:00.000Z'}));
    await OutboxStore.add(SESSION, makeItem({id: 'third', createdAt: '2027-03-01T10:02:00.000Z'}));
    const send = jest.fn(async (item: OutboxItem) => {
      if (item.id === 'second') {
        throw makeTimeoutError();
      }
    });
    expect(await drainOutbox({sessionID: SESSION, send, now})).toEqual({sent: 1, stoppedBy: 'retry'});
    expect(send.mock.calls.map(call => call[0].id)).toEqual(['first', 'second']);
    expect(OutboxStore.getSnapshot(SESSION).items.map(item => item.id)).toEqual(['second', 'third']);
  });

  it('never sends drafts or items needing review', async () => {
    const draft = makeItem({id: 'draft', state: 'draft', createdAt: '2027-03-01T10:00:00.000Z'});
    const review = makeItem({id: 'review', state: 'needsReview', createdAt: '2027-03-01T10:01:00.000Z'});
    await OutboxStore.add(SESSION, draft);
    await OutboxStore.add(SESSION, review);
    await OutboxStore.add(SESSION, makeItem({id: 'queued', createdAt: '2027-03-01T10:02:00.000Z'}));
    const send = jest.fn(async (_item: OutboxItem) => undefined);
    expect(await drainOutbox({sessionID: SESSION, send, now})).toEqual({sent: 1});
    expect(send.mock.calls.map(call => call[0].id)).toEqual(['queued']);
    expect(OutboxStore.getSnapshot(SESSION).items).toEqual([draft, review]);
  });

  it('skips an item open in a form and sends it once the form closes', async () => {
    const held = makeItem({id: 'held', createdAt: '2027-03-01T10:00:00.000Z'});
    await OutboxStore.add(SESSION, held);
    await OutboxStore.add(SESSION, makeItem({id: 'free', createdAt: '2027-03-01T10:01:00.000Z'}));
    OutboxStore.setEditing(SESSION, 'held', true);
    const send = jest.fn(async (_item: OutboxItem) => undefined);
    expect(await drainOutbox({sessionID: SESSION, send, now})).toEqual({sent: 1});
    expect(send.mock.calls.map(call => call[0].id)).toEqual(['free']);
    expect(OutboxStore.get(SESSION, 'held')).toEqual(held);
    OutboxStore.setEditing(SESSION, 'held', false);
    expect(await drainOutbox({sessionID: SESSION, send, now})).toEqual({sent: 1});
    expect(send.mock.calls.map(call => call[0].id)).toEqual(['free', 'held']);
  });

  it('leaves an item waiting out a delay, and sends it once its time has come', async () => {
    await OutboxStore.add(SESSION, makeItem({nextAttemptAt: FUTURE}));
    const send = jest.fn(async () => undefined);
    expect(await drainOutbox({sessionID: SESSION, send, now})).toEqual({sent: 0});
    expect(send).not.toHaveBeenCalled();
    expect(await drainOutbox({sessionID: SESSION, send, now: () => Date.parse(FUTURE)})).toEqual({sent: 1});
    expect(send).toHaveBeenCalledTimes(1);
  });

  it('two overlapping passes send each item once and the second is skipped', async () => {
    await OutboxStore.add(SESSION, makeItem({id: 'first', createdAt: '2027-03-01T10:00:00.000Z'}));
    await OutboxStore.add(SESSION, makeItem({id: 'second', createdAt: '2027-03-01T10:01:00.000Z'}));
    const releases: Array<() => void> = [];
    const send = jest.fn(
      (_item: OutboxItem) =>
        new Promise<void>(resolve => {
          releases.push(resolve);
        }),
    );
    const firstPass = drainOutbox({sessionID: SESSION, send, now});
    const secondPass = drainOutbox({sessionID: SESSION, send, now});
    expect(await secondPass).toEqual({sent: 0, skipped: true});
    // Let the first pass reach its first request, then answer each request as it arrives.
    for (let turn = 0; turn < 50 && send.mock.calls.length < 2; turn += 1) {
      releases.shift()?.();
      await new Promise<void>(resolve => setTimeout(resolve, 0));
    }
    releases.shift()?.();
    expect(await firstPass).toEqual({sent: 2});
    expect(send.mock.calls.map(call => call[0].id)).toEqual(['first', 'second']);
    expect(OutboxStore.getSnapshot(SESSION).items).toEqual([]);
  });

  it('a pass for one session does not block a pass for another', async () => {
    const other = 'session-b';
    await OutboxStore.add(SESSION, makeItem({id: 'mine'}));
    await OutboxStore.add(other, makeItem({id: 'theirs'}));
    let release: () => void = () => undefined;
    const slowSend = jest.fn(
      () =>
        new Promise<void>(resolve => {
          release = resolve;
        }),
    );
    const firstPass = drainOutbox({sessionID: SESSION, send: slowSend, now});
    const otherSend = jest.fn(async () => undefined);
    expect(await drainOutbox({sessionID: other, send: otherSend, now})).toEqual({sent: 1});
    for (let turn = 0; turn < 50 && slowSend.mock.calls.length < 1; turn += 1) {
      await new Promise<void>(resolve => setTimeout(resolve, 0));
    }
    release();
    expect(await firstPass).toEqual({sent: 1});
  });

  it('a new pass can run after one that failed', async () => {
    await OutboxStore.add(SESSION, makeItem());
    const failing = jest.fn(async () => {
      throw makeNetworkError();
    });
    expect(await drainOutbox({sessionID: SESSION, send: failing, now})).toEqual({sent: 0, stoppedBy: 'retry'});
    const working = jest.fn(async () => undefined);
    const later = () => NOW + 60 * 60_000;
    expect(await drainOutbox({sessionID: SESSION, send: working, now: later})).toEqual({sent: 1});
    expect(working).toHaveBeenCalledTimes(1);
  });

  it.each<[string, () => unknown]>([
    ['a network error', makeNetworkError],
    ['a timeout', makeTimeoutError],
    ['a 500', () => makeHttpError(500)],
    ['a 401', () => makeHttpError(401)],
    ['a 429', () => makeHttpError(429)],
    ['a 409', () => makeHttpError(409)],
    ['a 400', () => makeHttpError(400)],
    ['a 404', () => makeHttpError(404)],
    ['a plain Error', () => new Error('boom')],
    ['a string', () => 'boom'],
    ['undefined', () => undefined],
  ])('a send rejected with %s never leaves the item stuck in sending', async (_name, makeError) => {
    await OutboxStore.add(SESSION, makeItem());
    const send = jest.fn(() => Promise.reject(makeError()));
    await expect(drainOutbox({sessionID: SESSION, send, now})).resolves.toBeDefined();
    expect(send).toHaveBeenCalledTimes(1);
    expect(OutboxStore.get(SESSION, 'item-1')?.state).not.toBe('sending');
    expect(['queued', 'needsReview']).toContain(OutboxStore.get(SESSION, 'item-1')?.state);
    expect(readDisk().map(item => item.state)).not.toContain('sending');
    expect(readDisk()).toEqual([JSON.parse(JSON.stringify(OutboxStore.get(SESSION, 'item-1')))]);
  });

  it('a send that throws before returning a promise does not leave the item stuck in sending either', async () => {
    await OutboxStore.add(SESSION, makeItem());
    const send = jest.fn((): Promise<void> => {
      throw new Error('boom');
    });
    expect(await drainOutbox({sessionID: SESSION, send, now})).toEqual({sent: 0, stoppedBy: 'retry'});
    expect(OutboxStore.get(SESSION, 'item-1')).toMatchObject({state: 'queued', outcomeUnknown: true});
    expect(readDisk()[0].state).toBe('queued');
  });

  it('an onSent that throws does not stop the rest of the queue', async () => {
    await OutboxStore.add(SESSION, makeItem({id: 'first', createdAt: '2027-03-01T10:00:00.000Z'}));
    await OutboxStore.add(SESSION, makeItem({id: 'second', createdAt: '2027-03-01T10:01:00.000Z'}));
    const send = jest.fn(async () => undefined);
    const onSent = jest.fn(() => {
      throw new Error('listener broke');
    });
    expect(await drainOutbox({sessionID: SESSION, send, onSent, now})).toEqual({sent: 2});
    expect(send).toHaveBeenCalledTimes(2);
    expect(OutboxStore.getSnapshot(SESSION).items).toEqual([]);
  });
});

describe('getNextAttemptTime with delays and holds', () => {
  const at = (iso: string) => Date.parse(iso);

  it('ignores delays that have already ended and items open in a form', () => {
    const items = [
      makeItem({id: 'past', nextAttemptAt: '2027-03-01T10:00:00.000Z'}),
      makeItem({id: 'held', nextAttemptAt: '2027-03-01T10:05:00.000Z'}),
      makeItem({id: 'future', nextAttemptAt: '2027-03-01T10:10:00.000Z'}),
    ];
    const current = at('2027-03-01T10:01:00.000Z');
    expect(getNextAttemptTime(items, new Set(['held']), current)).toBe(at('2027-03-01T10:10:00.000Z'));
    expect(getNextAttemptTime(items.slice(0, 2), new Set(['held']), current)).toBeUndefined();
  });
});
