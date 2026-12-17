/**
 * The outbox keeps content made offline in one JSON file per session. The file system is mocked in memory
 * here: the store and its storage layer are the things under test, not the native module.
 */
const mockFiles = new Map<string, string>();
/** Milliseconds each coming `File.write` takes, first write first. A write with no entry lands at once. */
const mockWriteDelays: number[] = [];
/** When set, the next `File.write` rejects with it. */
const mockWriteFailures: Error[] = [];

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
      const failure = mockWriteFailures.shift();
      if (failure) {
        throw failure;
      }
      const delay = mockWriteDelays.shift();
      if (delay !== undefined) {
        await new Promise<void>(resolve => setTimeout(resolve, delay));
      }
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

import {FezType} from '#src/Enums/FezType';
import {type OutboxItem, OutboxItemSchema} from '#src/Libraries/Outbox/OutboxSchema';
import {EMPTY_OUTBOX_SNAPSHOT, OutboxStore} from '#src/Libraries/Outbox/OutboxStore';
import {OutboxStorage} from '#src/Libraries/Storage/OutboxStorage';

const SESSION = 'session-a';
const OTHER_SESSION = 'session-b';
const OLD_STAMP = '2027-03-01T10:00:00.000Z';

const filePath = (sessionID: string) => `document/outbox-${sessionID}.json`;
const tempPath = (sessionID: string) => `${filePath(sessionID)}.tmp`;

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
  createdAt: OLD_STAMP,
  updatedAt: OLD_STAMP,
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

/** Puts a file on the mocked disk as a previous run of the app would have left it. */
const seedFile = (sessionID: string, items: unknown[]) => {
  mockFiles.set(filePath(sessionID), JSON.stringify({version: 1, items}));
};

/** The items in a session's file, exactly as stored. */
const readDisk = (sessionID: string): OutboxItem[] => {
  const raw = mockFiles.get(filePath(sessionID));
  return raw === undefined ? [] : (JSON.parse(raw) as {items: OutboxItem[]}).items;
};

/** Forgets memory and reads the file again, as a fresh launch of the app does. */
const restart = async (sessionID: string) => {
  OutboxStore.reset();
  await OutboxStore.hydrate(sessionID);
  return OutboxStore.getSnapshot(sessionID);
};

beforeEach(() => {
  mockFiles.clear();
  mockWriteDelays.length = 0;
  mockWriteFailures.length = 0;
  OutboxStore.reset();
});

describe('OutboxItemSchema', () => {
  it('accepts a well-formed item and refuses one without its request body or with an unknown state', () => {
    expect(OutboxItemSchema.safeParse(makeItem()).success).toBe(true);
    const {body: _body, ...withoutBody} = makeItem();
    expect(OutboxItemSchema.safeParse(withoutBody).success).toBe(false);
    expect(OutboxItemSchema.safeParse({...makeItem(), state: 'sent'}).success).toBe(false);
    expect(OutboxItemSchema.safeParse({...makeItem(), kind: 'forumPostCreate'}).success).toBe(false);
  });
});

describe('OutboxStorage', () => {
  it('reads an absent file as empty', async () => {
    expect(await OutboxStorage.read(SESSION)).toEqual([]);
  });

  it('round-trips items and leaves no temp file behind', async () => {
    const items = [makeItem({id: 'a'}), makeItem({id: 'b', state: 'draft'})];
    await OutboxStorage.write(SESSION, items);
    expect(await OutboxStorage.read(SESSION)).toEqual(items);
    expect(mockFiles.has(tempPath(SESSION))).toBe(false);
  });

  it('replaces the previous contents on a second write', async () => {
    await OutboxStorage.write(SESSION, [makeItem({id: 'a'}), makeItem({id: 'b'})]);
    await OutboxStorage.write(SESSION, [makeItem({id: 'c'})]);
    expect((await OutboxStorage.read(SESSION)).map(item => item.id)).toEqual(['c']);
  });

  it('does not touch the real file when the temp write fails', async () => {
    await OutboxStorage.write(SESSION, [makeItem({id: 'a'})]);
    mockWriteFailures.push(new Error('disk full'));
    await expect(OutboxStorage.write(SESSION, [makeItem({id: 'b'})])).rejects.toThrow('disk full');
    expect((await OutboxStorage.read(SESSION)).map(item => item.id)).toEqual(['a']);
  });

  it('drops only the item that fails the schema', async () => {
    seedFile(SESSION, [makeItem({id: 'good'}), {id: 'bad', kind: 'personalEventCreate', state: 'queued'}]);
    expect((await OutboxStorage.read(SESSION)).map(item => item.id)).toEqual(['good']);
  });

  it('reads a corrupt file, or one of the wrong shape, as empty without throwing', async () => {
    mockFiles.set(filePath(SESSION), '{not json');
    await expect(OutboxStorage.read(SESSION)).resolves.toEqual([]);
    mockFiles.set(filePath(SESSION), JSON.stringify({version: 2, items: [makeItem()]}));
    await expect(OutboxStorage.read(SESSION)).resolves.toEqual([]);
    mockFiles.set(filePath(SESSION), JSON.stringify([makeItem()]));
    await expect(OutboxStorage.read(SESSION)).resolves.toEqual([]);
  });

  it('remove deletes the file and a leftover temp file, and is safe when neither exists', async () => {
    await OutboxStorage.write(SESSION, [makeItem()]);
    mockFiles.set(tempPath(SESSION), 'partial');
    OutboxStorage.remove(SESSION);
    expect(mockFiles.size).toBe(0);
    expect(() => OutboxStorage.remove(SESSION)).not.toThrow();
  });

  it('keeps sessions in separate files', async () => {
    await OutboxStorage.write(SESSION, [makeItem({id: 'mine'})]);
    await OutboxStorage.write(OTHER_SESSION, [makeItem({id: 'theirs'})]);
    expect((await OutboxStorage.read(SESSION)).map(item => item.id)).toEqual(['mine']);
    expect((await OutboxStorage.read(OTHER_SESSION)).map(item => item.id)).toEqual(['theirs']);
  });
});

describe('OutboxStore hydrate', () => {
  it('starts unloaded and empty, and is loaded after hydrating a session with no file', async () => {
    expect(OutboxStore.getSnapshot(SESSION)).toBe(EMPTY_OUTBOX_SNAPSHOT);
    expect(OutboxStore.getSnapshot(SESSION).loaded).toBe(false);
    await OutboxStore.hydrate(SESSION);
    expect(OutboxStore.getSnapshot(SESSION)).toMatchObject({items: [], loaded: true, kick: 0});
  });

  it('reads an added item back from the file after a restart', async () => {
    const item = makeItem();
    await OutboxStore.add(SESSION, item);
    const snapshot = await restart(SESSION);
    expect(snapshot.loaded).toBe(true);
    expect(snapshot.items).toEqual([item]);
  });

  it('turns an item stored as sending into queued with its outcome unknown', async () => {
    seedFile(SESSION, [makeItem({id: 'in-flight', state: 'sending', outcomeUnknown: false, attempts: 1})]);
    await OutboxStore.hydrate(SESSION);
    expect(OutboxStore.get(SESSION, 'in-flight')).toMatchObject({
      state: 'queued',
      outcomeUnknown: true,
      attempts: 1,
    });
  });

  it('leaves the other states and their outcomeUnknown as stored', async () => {
    seedFile(SESSION, [
      makeItem({id: 'q', state: 'queued', createdAt: '2027-03-01T10:00:00.000Z'}),
      makeItem({id: 'd', state: 'draft', createdAt: '2027-03-01T10:01:00.000Z'}),
      makeItem({id: 'r', state: 'needsReview', outcomeUnknown: true, createdAt: '2027-03-01T10:02:00.000Z'}),
    ]);
    await OutboxStore.hydrate(SESSION);
    expect(OutboxStore.getSnapshot(SESSION).items.map(item => [item.id, item.state, item.outcomeUnknown])).toEqual([
      ['q', 'queued', false],
      ['d', 'draft', false],
      ['r', 'needsReview', true],
    ]);
  });

  it('keeps the valid item of a file that also holds an invalid one', async () => {
    seedFile(SESSION, [{id: 'bad', state: 'queued'}, makeItem({id: 'good'})]);
    await OutboxStore.hydrate(SESSION);
    expect(OutboxStore.getSnapshot(SESSION).items.map(item => item.id)).toEqual(['good']);
    expect(OutboxStore.getSnapshot(SESSION).loaded).toBe(true);
  });

  it('hydrates empty from a corrupt file without throwing', async () => {
    mockFiles.set(filePath(SESSION), 'not json at all');
    await expect(OutboxStore.hydrate(SESSION)).resolves.toBeUndefined();
    expect(OutboxStore.getSnapshot(SESSION)).toMatchObject({items: [], loaded: true});
  });

  it('reads the file once: a second hydrate does not undo changes made since', async () => {
    seedFile(SESSION, [makeItem({id: 'a'})]);
    await OutboxStore.hydrate(SESSION);
    seedFile(SESSION, [makeItem({id: 'a'}), makeItem({id: 'b'})]);
    await OutboxStore.hydrate(SESSION);
    expect(OutboxStore.getSnapshot(SESSION).items.map(item => item.id)).toEqual(['a']);
  });

  it('does not lose an add issued while the file is still being read', async () => {
    seedFile(SESSION, [makeItem({id: 'stored', createdAt: '2027-03-01T09:00:00.000Z'})]);
    const hydration = OutboxStore.hydrate(SESSION);
    const add = OutboxStore.add(SESSION, makeItem({id: 'new', createdAt: '2027-03-01T11:00:00.000Z'}));
    await Promise.all([hydration, add]);
    expect(OutboxStore.getSnapshot(SESSION).items.map(item => item.id)).toEqual(['stored', 'new']);
    expect(readDisk(SESSION).map(item => item.id)).toEqual(['stored', 'new']);
  });
});

describe('OutboxStore snapshot and subscribers', () => {
  it('returns the same snapshot until something changes, and a new one after', async () => {
    await OutboxStore.add(SESSION, makeItem());
    const first = OutboxStore.getSnapshot(SESSION);
    expect(OutboxStore.getSnapshot(SESSION)).toBe(first);
    await OutboxStore.update(SESSION, 'item-1', {state: 'draft'});
    const second = OutboxStore.getSnapshot(SESSION);
    expect(second).not.toBe(first);
    expect(second.items).not.toBe(first.items);
    expect(first.items[0].state).toBe('queued');
    expect(OutboxStore.getSnapshot(SESSION)).toBe(second);
  });

  it('calls subscribers on every change and not after they unsubscribe', async () => {
    const listener = jest.fn();
    const unsubscribe = OutboxStore.subscribe(SESSION, listener);
    await OutboxStore.hydrate(SESSION);
    expect(listener).toHaveBeenCalledTimes(1);
    await OutboxStore.add(SESSION, makeItem());
    expect(listener).toHaveBeenCalledTimes(2);
    await OutboxStore.update(SESSION, 'item-1', {state: 'draft'});
    expect(listener).toHaveBeenCalledTimes(3);
    await OutboxStore.remove(SESSION, 'item-1');
    expect(listener).toHaveBeenCalledTimes(4);
    unsubscribe();
    await OutboxStore.add(SESSION, makeItem({id: 'item-2'}));
    expect(listener).toHaveBeenCalledTimes(4);
  });

  it('shows the listener the new snapshot, and does not tell another session', async () => {
    const seen: number[] = [];
    const other = jest.fn();
    OutboxStore.subscribe(SESSION, () => seen.push(OutboxStore.getSnapshot(SESSION).items.length));
    OutboxStore.subscribe(OTHER_SESSION, other);
    await OutboxStore.add(SESSION, makeItem());
    expect(seen[seen.length - 1]).toBe(1);
    expect(other).not.toHaveBeenCalled();
  });
});

describe('OutboxStore add, get, update, remove', () => {
  it('returns items oldest first by createdAt whatever the insertion order', async () => {
    await OutboxStore.add(SESSION, makeItem({id: 'middle', createdAt: '2027-03-01T11:00:00.000Z'}));
    await OutboxStore.add(SESSION, makeItem({id: 'newest', createdAt: '2027-03-01T12:00:00.000Z'}));
    await OutboxStore.add(SESSION, makeItem({id: 'oldest', createdAt: '2027-03-01T10:00:00.000Z'}));
    expect(OutboxStore.getSnapshot(SESSION).items.map(item => item.id)).toEqual(['oldest', 'middle', 'newest']);
    expect((await restart(SESSION)).items.map(item => item.id)).toEqual(['oldest', 'middle', 'newest']);
  });

  it('sorts a file that was stored out of order', async () => {
    seedFile(SESSION, [
      makeItem({id: 'newest', createdAt: '2027-03-01T12:00:00.000Z'}),
      makeItem({id: 'oldest', createdAt: '2027-03-01T10:00:00.000Z'}),
    ]);
    await OutboxStore.hydrate(SESSION);
    expect(OutboxStore.getSnapshot(SESSION).items.map(item => item.id)).toEqual(['oldest', 'newest']);
  });

  it('get finds an item by id and is undefined for an unknown one', async () => {
    const item = makeItem();
    await OutboxStore.add(SESSION, item);
    expect(OutboxStore.get(SESSION, 'item-1')).toEqual(item);
    expect(OutboxStore.get(SESSION, 'nope')).toBeUndefined();
    expect(OutboxStore.get(OTHER_SESSION, 'item-1')).toBeUndefined();
  });

  it('update on a missing id changes nothing and tells nobody', async () => {
    await OutboxStore.add(SESSION, makeItem());
    const before = OutboxStore.getSnapshot(SESSION);
    const diskBefore = mockFiles.get(filePath(SESSION));
    const listener = jest.fn();
    OutboxStore.subscribe(SESSION, listener);
    await OutboxStore.update(SESSION, 'nope', {state: 'draft'});
    expect(OutboxStore.getSnapshot(SESSION)).toBe(before);
    expect(listener).not.toHaveBeenCalled();
    expect(mockFiles.get(filePath(SESSION))).toBe(diskBefore);
  });

  it('update changes the fields given, stamps updatedAt and writes to disk', async () => {
    await OutboxStore.add(SESSION, makeItem());
    const startedAt = Date.now();
    await OutboxStore.update(SESSION, 'item-1', {state: 'needsReview', attempts: 3});
    const updated = OutboxStore.get(SESSION, 'item-1');
    expect(updated).toMatchObject({state: 'needsReview', attempts: 3, idempotencyKey: 'key-1', createdAt: OLD_STAMP});
    expect(updated?.updatedAt).not.toBe(OLD_STAMP);
    expect(Date.parse(updated?.updatedAt ?? '')).toBeGreaterThanOrEqual(startedAt);
    expect(updated?.updatedAt).toBe(new Date(Date.parse(updated?.updatedAt ?? '')).toISOString());
    expect(readDisk(SESSION)).toEqual([updated]);
  });

  it('update leaves the other items alone', async () => {
    const other = makeItem({id: 'other', createdAt: '2027-03-01T11:00:00.000Z'});
    await OutboxStore.add(SESSION, makeItem());
    await OutboxStore.add(SESSION, other);
    await OutboxStore.update(SESSION, 'item-1', {state: 'draft'});
    expect(OutboxStore.get(SESSION, 'other')).toEqual(other);
  });

  it('remove takes the item out of memory and the file, and is a no-op for a missing id', async () => {
    await OutboxStore.add(SESSION, makeItem({id: 'a'}));
    await OutboxStore.add(SESSION, makeItem({id: 'b', createdAt: '2027-03-01T11:00:00.000Z'}));
    await OutboxStore.remove(SESSION, 'a');
    expect(OutboxStore.getSnapshot(SESSION).items.map(item => item.id)).toEqual(['b']);
    expect(readDisk(SESSION).map(item => item.id)).toEqual(['b']);
    const before = OutboxStore.getSnapshot(SESSION);
    await OutboxStore.remove(SESSION, 'a');
    expect(OutboxStore.getSnapshot(SESSION)).toBe(before);
  });

  it('ends with the later of two rapid updates on disk, even when the first write is the slow one', async () => {
    await OutboxStore.add(SESSION, makeItem());
    mockWriteDelays.push(30, 0);
    const first = OutboxStore.update(SESSION, 'item-1', {attempts: 1});
    const second = OutboxStore.update(SESSION, 'item-1', {attempts: 2});
    await Promise.all([first, second]);
    expect(OutboxStore.get(SESSION, 'item-1')?.attempts).toBe(2);
    expect(readDisk(SESSION)[0].attempts).toBe(2);
    expect(mockFiles.has(tempPath(SESSION))).toBe(false);
    expect((await restart(SESSION)).items[0].attempts).toBe(2);
  });

  it('keeps every item of several adds issued at once', async () => {
    mockWriteDelays.push(20, 0, 10);
    await Promise.all([
      OutboxStore.add(SESSION, makeItem({id: 'a', createdAt: '2027-03-01T10:00:00.000Z'})),
      OutboxStore.add(SESSION, makeItem({id: 'b', createdAt: '2027-03-01T10:01:00.000Z'})),
      OutboxStore.add(SESSION, makeItem({id: 'c', createdAt: '2027-03-01T10:02:00.000Z'})),
    ]);
    expect(readDisk(SESSION).map(item => item.id)).toEqual(['a', 'b', 'c']);
  });

  it('keeps the item in memory when a write fails, and the next change writes it', async () => {
    mockWriteFailures.push(new Error('disk full'));
    await expect(OutboxStore.add(SESSION, makeItem({id: 'a'}))).resolves.toBeUndefined();
    expect(OutboxStore.get(SESSION, 'a')).toBeDefined();
    expect(readDisk(SESSION)).toEqual([]);
    await OutboxStore.add(SESSION, makeItem({id: 'b', createdAt: '2027-03-01T11:00:00.000Z'}));
    expect(readDisk(SESSION).map(item => item.id)).toEqual(['a', 'b']);
  });
});

describe('OutboxStore requestSend', () => {
  it.each(['draft', 'needsReview'] as const)('queues a %s item, clears its retry state and kicks', async state => {
    await OutboxStore.add(
      SESSION,
      makeItem({
        state,
        nextAttemptAt: '2027-03-01T12:00:00.000Z',
        transientFailures: 3,
        serverErrors: 2,
        attempts: 4,
      }),
    );
    const kickBefore = OutboxStore.getSnapshot(SESSION).kick;
    await OutboxStore.requestSend(SESSION, 'item-1');
    const item = OutboxStore.get(SESSION, 'item-1');
    expect(item).toMatchObject({state: 'queued', transientFailures: 0, serverErrors: 0, attempts: 4});
    expect(item?.nextAttemptAt).toBeUndefined();
    expect(item?.updatedAt).not.toBe(OLD_STAMP);
    expect(OutboxStore.getSnapshot(SESSION).kick).toBe(kickBefore + 1);
    const [stored] = readDisk(SESSION);
    expect(stored).toMatchObject({state: 'queued', transientFailures: 0, serverErrors: 0});
    expect(stored.nextAttemptAt).toBeUndefined();
  });

  it('drops the retry delay of an item that is already queued', async () => {
    await OutboxStore.add(SESSION, makeItem({nextAttemptAt: '2099-01-01T00:00:00.000Z', transientFailures: 2}));
    await OutboxStore.requestSend(SESSION, 'item-1');
    expect(OutboxStore.get(SESSION, 'item-1')).toMatchObject({state: 'queued', transientFailures: 0});
    expect(OutboxStore.get(SESSION, 'item-1')?.nextAttemptAt).toBeUndefined();
  });

  it('increments kick each time', async () => {
    await OutboxStore.add(SESSION, makeItem({state: 'draft'}));
    await OutboxStore.requestSend(SESSION, 'item-1');
    await OutboxStore.requestSend(SESSION, 'item-1');
    expect(OutboxStore.getSnapshot(SESSION).kick).toBe(2);
  });

  it('with a new idempotency key replaces the key and marks the outcome as known', async () => {
    await OutboxStore.add(SESSION, makeItem({state: 'needsReview', outcomeUnknown: true}));
    await OutboxStore.requestSend(SESSION, 'item-1', 'key-2');
    expect(OutboxStore.get(SESSION, 'item-1')).toMatchObject({
      state: 'queued',
      idempotencyKey: 'key-2',
      outcomeUnknown: false,
    });
    expect(readDisk(SESSION)[0]).toMatchObject({idempotencyKey: 'key-2', outcomeUnknown: false});
  });

  it.each([true, false])('without a key keeps the key and outcomeUnknown %s', async outcomeUnknown => {
    await OutboxStore.add(SESSION, makeItem({state: 'needsReview', outcomeUnknown}));
    await OutboxStore.requestSend(SESSION, 'item-1');
    expect(OutboxStore.get(SESSION, 'item-1')).toMatchObject({
      state: 'queued',
      idempotencyKey: 'key-1',
      outcomeUnknown,
    });
  });

  it('does not touch an item that is sending, with or without a new key', async () => {
    const sending = makeItem({
      state: 'sending',
      outcomeUnknown: true,
      attempts: 1,
      transientFailures: 2,
      serverErrors: 1,
      nextAttemptAt: '2027-03-01T12:00:00.000Z',
    });
    await OutboxStore.add(SESSION, sending);
    await OutboxStore.requestSend(SESSION, 'item-1');
    expect(OutboxStore.get(SESSION, 'item-1')).toEqual(sending);
    await OutboxStore.requestSend(SESSION, 'item-1', 'key-2');
    expect(OutboxStore.get(SESSION, 'item-1')).toEqual(sending);
    expect(readDisk(SESSION)).toEqual([sending]);
  });

  it('changes only the item asked for', async () => {
    const other = makeItem({id: 'other', state: 'draft', createdAt: '2027-03-01T11:00:00.000Z'});
    await OutboxStore.add(SESSION, makeItem({state: 'draft'}));
    await OutboxStore.add(SESSION, other);
    await OutboxStore.requestSend(SESSION, 'item-1', 'key-2');
    expect(OutboxStore.get(SESSION, 'other')).toEqual(other);
  });
});

describe('OutboxStore setEditing', () => {
  it('adds and removes ids, replacing the set each time', () => {
    const before = OutboxStore.getSnapshot(SESSION).editing;
    OutboxStore.setEditing(SESSION, 'a', true);
    OutboxStore.setEditing(SESSION, 'b', true);
    expect(Array.from(OutboxStore.getSnapshot(SESSION).editing).sort()).toEqual(['a', 'b']);
    expect(before.size).toBe(0);
    OutboxStore.setEditing(SESSION, 'a', false);
    expect(Array.from(OutboxStore.getSnapshot(SESSION).editing)).toEqual(['b']);
    expect(EMPTY_OUTBOX_SNAPSHOT.editing.size).toBe(0);
  });

  it('notifies only on an actual change', () => {
    const listener = jest.fn();
    OutboxStore.subscribe(SESSION, listener);
    OutboxStore.setEditing(SESSION, 'a', false);
    expect(listener).toHaveBeenCalledTimes(0);
    OutboxStore.setEditing(SESSION, 'a', true);
    expect(listener).toHaveBeenCalledTimes(1);
    const snapshot = OutboxStore.getSnapshot(SESSION);
    OutboxStore.setEditing(SESSION, 'a', true);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(OutboxStore.getSnapshot(SESSION)).toBe(snapshot);
    OutboxStore.setEditing(SESSION, 'a', false);
    expect(listener).toHaveBeenCalledTimes(2);
    OutboxStore.setEditing(SESSION, 'a', false);
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('is kept per session and is not written to the file', async () => {
    await OutboxStore.add(SESSION, makeItem());
    const diskBefore = mockFiles.get(filePath(SESSION));
    OutboxStore.setEditing(SESSION, 'item-1', true);
    expect(OutboxStore.getSnapshot(OTHER_SESSION).editing.has('item-1')).toBe(false);
    expect(mockFiles.get(filePath(SESSION))).toBe(diskBefore);
    expect((await restart(SESSION)).editing.size).toBe(0);
  });
});

describe('OutboxStore removeAllForSession', () => {
  it('empties memory, clears editing and deletes the file', async () => {
    await OutboxStore.add(SESSION, makeItem());
    OutboxStore.setEditing(SESSION, 'item-1', true);
    const listener = jest.fn();
    OutboxStore.subscribe(SESSION, listener);
    await OutboxStore.removeAllForSession(SESSION);
    expect(OutboxStore.getSnapshot(SESSION).items).toEqual([]);
    expect(OutboxStore.getSnapshot(SESSION).editing.size).toBe(0);
    expect(listener).toHaveBeenCalled();
    expect(mockFiles.has(filePath(SESSION))).toBe(false);
    expect(mockFiles.has(tempPath(SESSION))).toBe(false);
    expect((await restart(SESSION)).items).toEqual([]);
  });

  it('leaves another session untouched in memory and on disk', async () => {
    await OutboxStore.add(SESSION, makeItem({id: 'mine'}));
    await OutboxStore.add(OTHER_SESSION, makeItem({id: 'theirs'}));
    OutboxStore.setEditing(OTHER_SESSION, 'theirs', true);
    await OutboxStore.removeAllForSession(SESSION);
    expect(OutboxStore.getSnapshot(OTHER_SESSION).items.map(item => item.id)).toEqual(['theirs']);
    expect(OutboxStore.getSnapshot(OTHER_SESSION).editing.has('theirs')).toBe(true);
    expect(readDisk(OTHER_SESSION).map(item => item.id)).toEqual(['theirs']);
    expect((await restart(OTHER_SESSION)).items.map(item => item.id)).toEqual(['theirs']);
  });

  it('deletes the file of a session that was never read into memory', async () => {
    seedFile(SESSION, [makeItem()]);
    await OutboxStore.removeAllForSession(SESSION);
    expect(mockFiles.has(filePath(SESSION))).toBe(false);
    await OutboxStore.hydrate(SESSION);
    expect(OutboxStore.getSnapshot(SESSION).items).toEqual([]);
  });

  it('a hydrate started just before it does not resurrect items', async () => {
    seedFile(SESSION, [makeItem()]);
    const hydration = OutboxStore.hydrate(SESSION);
    const removal = OutboxStore.removeAllForSession(SESSION);
    await Promise.all([hydration, removal]);
    expect(OutboxStore.getSnapshot(SESSION).items).toEqual([]);
    expect(mockFiles.has(filePath(SESSION))).toBe(false);
  });

  it('a hydrate started just after it does not resurrect items', async () => {
    seedFile(SESSION, [makeItem()]);
    const removal = OutboxStore.removeAllForSession(SESSION);
    const hydration = OutboxStore.hydrate(SESSION);
    await Promise.all([removal, hydration]);
    expect(OutboxStore.getSnapshot(SESSION).items).toEqual([]);
    expect(mockFiles.has(filePath(SESSION))).toBe(false);
  });

  it('a write still under way cannot put the file back', async () => {
    await OutboxStore.add(SESSION, makeItem());
    mockWriteDelays.push(30);
    const update = OutboxStore.update(SESSION, 'item-1', {attempts: 1});
    const removal = OutboxStore.removeAllForSession(SESSION);
    await Promise.all([update, removal]);
    expect(OutboxStore.getSnapshot(SESSION).items).toEqual([]);
    expect(mockFiles.has(filePath(SESSION))).toBe(false);
    expect(mockFiles.has(tempPath(SESSION))).toBe(false);
  });

  it('the session can be used again afterwards', async () => {
    await OutboxStore.add(SESSION, makeItem({id: 'old'}));
    await OutboxStore.removeAllForSession(SESSION);
    await OutboxStore.add(SESSION, makeItem({id: 'new'}));
    expect(OutboxStore.getSnapshot(SESSION).items.map(item => item.id)).toEqual(['new']);
    expect(readDisk(SESSION).map(item => item.id)).toEqual(['new']);
  });
});

describe('OutboxStore removePending', () => {
  it('removes everything but drafts, in memory and on disk', async () => {
    await OutboxStore.add(SESSION, makeItem({id: 'queued', state: 'queued'}));
    await OutboxStore.add(SESSION, makeItem({id: 'sending', state: 'sending'}));
    await OutboxStore.add(SESSION, makeItem({id: 'review', state: 'needsReview'}));
    await OutboxStore.add(SESSION, makeItem({id: 'draft', state: 'draft'}));
    await OutboxStore.removePending(SESSION);
    expect(OutboxStore.getSnapshot(SESSION).items.map(item => item.id)).toEqual(['draft']);
    OutboxStore.reset();
    await OutboxStore.hydrate(SESSION);
    expect(OutboxStore.getSnapshot(SESSION).items.map(item => item.id)).toEqual(['draft']);
  });

  it('leaves the snapshot alone when there are only drafts', async () => {
    await OutboxStore.add(SESSION, makeItem({id: 'draft', state: 'draft'}));
    const before = OutboxStore.getSnapshot(SESSION);
    await OutboxStore.removePending(SESSION);
    expect(OutboxStore.getSnapshot(SESSION)).toBe(before);
  });
});
