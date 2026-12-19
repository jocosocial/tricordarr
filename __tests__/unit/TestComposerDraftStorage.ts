/**
 * Composer drafts keep text in AsyncStorage and photos as files. Both are mocked in memory here: the
 * store is the thing under test, not the native modules.
 */
const mockItems = new Map<string, string>();
const mockFiles = new Map<string, string>();
const mockDirs = new Set<string>();

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async (key: string) => mockItems.get(key) ?? null),
  setItem: jest.fn(async (key: string, value: string) => {
    mockItems.set(key, value);
  }),
  removeItem: jest.fn(async (key: string) => {
    mockItems.delete(key);
  }),
  getAllKeys: jest.fn(async () => Array.from(mockItems.keys())),
  getMany: jest.fn(async (keys: string[]) => Object.fromEntries(keys.map(key => [key, mockItems.get(key) ?? null]))),
  removeMany: jest.fn(async (keys: string[]) => {
    keys.forEach(key => mockItems.delete(key));
  }),
}));

jest.mock('expo-file-system', () => {
  const join = (parts: unknown[]) =>
    parts.map(part => (typeof part === 'string' ? part : (part as {uri: string}).uri)).join('/');
  class MockDirectory {
    uri: string;
    constructor(...parts: unknown[]) {
      this.uri = join(parts);
    }
    get exists() {
      return mockDirs.has(this.uri);
    }
    // Like create({intermediates: true}): every parent folder exists afterwards too.
    create() {
      const parts = this.uri.split('/');
      parts.forEach((_part, index) => mockDirs.add(parts.slice(0, index + 1).join('/')));
    }
    delete() {
      mockDirs.delete(this.uri);
      Array.from(mockDirs)
        .filter(dir => dir.startsWith(`${this.uri}/`))
        .forEach(dir => mockDirs.delete(dir));
      Array.from(mockFiles.keys())
        .filter(file => file.startsWith(`${this.uri}/`))
        .forEach(file => mockFiles.delete(file));
    }
  }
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
  }
  return {Directory: MockDirectory, File: MockFile, Paths: {document: 'document'}};
});

jest.mock('#src/Libraries/Logger', () => ({
  createLogger: () => ({debug: jest.fn(), info: jest.fn(), warn: jest.fn(), error: jest.fn()}),
}));

import {FezType} from '#src/Enums/FezType';
import {
  ComposerDraftIDs,
  ComposerDraftStorage,
  type ComposerDraftTarget,
  getComposerDraftID,
  isEmptyDraft,
} from '#src/Libraries/Storage/ComposerDraftStorage';

const forumTarget: ComposerDraftTarget = {kind: 'forum', forumID: 'f1', title: 'Thread One'};
const fezTarget: ComposerDraftTarget = {kind: 'fez', fezID: 'z1', fezType: FezType.dining, title: 'Dinner'};
const SESSION = 'session-a';

beforeEach(() => {
  mockItems.clear();
  mockFiles.clear();
  mockDirs.clear();
});

describe('draft IDs', () => {
  it('are one per forum thread or fez', () => {
    expect(getComposerDraftID(forumTarget)).toBe(ComposerDraftIDs.forum('f1'));
    expect(getComposerDraftID(fezTarget)).toBe(ComposerDraftIDs.fez('z1'));
    expect(getComposerDraftID(forumTarget)).not.toBe(getComposerDraftID(fezTarget));
  });
});

describe('isEmptyDraft', () => {
  it('treats blank text with no photos as empty, but not photos alone', () => {
    expect(isEmptyDraft('', 0)).toBe(true);
    expect(isEmptyDraft('  \n ', 0)).toBe(true);
    expect(isEmptyDraft('', 1)).toBe(false);
    expect(isEmptyDraft('hi', 0)).toBe(false);
  });
});

describe('ComposerDraftStorage', () => {
  it('round-trips text', async () => {
    await ComposerDraftStorage.setText(SESSION, forumTarget, 'hello');
    expect(await ComposerDraftStorage.get(SESSION, ComposerDraftIDs.forum('f1'))).toEqual({text: 'hello', images: []});
  });

  it('returns null when there is no draft, and for a corrupt value', async () => {
    expect(await ComposerDraftStorage.get(SESSION, ComposerDraftIDs.forum('nope'))).toBeNull();
    await ComposerDraftStorage.setText(SESSION, forumTarget, 'hello');
    const key = Array.from(mockItems.keys())[0];
    mockItems.set(key, '{not json');
    expect(await ComposerDraftStorage.get(SESSION, ComposerDraftIDs.forum('f1'))).toBeNull();
    mockItems.set(key, JSON.stringify({text: 5}));
    expect(await ComposerDraftStorage.get(SESSION, ComposerDraftIDs.forum('f1'))).toBeNull();
  });

  it('deletes the draft when the text goes blank and there are no photos', async () => {
    await ComposerDraftStorage.setText(SESSION, forumTarget, 'hello');
    await ComposerDraftStorage.setText(SESSION, forumTarget, '   ');
    expect(mockItems.size).toBe(0);
  });

  it('keeps createdAt across saves, advances updatedAt, and refreshes the title', async () => {
    jest.useFakeTimers();
    try {
      jest.setSystemTime(new Date('2027-03-01T10:00:00.000Z'));
      await ComposerDraftStorage.setText(SESSION, forumTarget, 'one');
      jest.setSystemTime(new Date('2027-03-01T10:05:00.000Z'));
      await ComposerDraftStorage.setText(SESSION, {...forumTarget, title: 'Renamed'}, 'two');
    } finally {
      jest.useRealTimers();
    }
    const [draft] = await ComposerDraftStorage.list(SESSION);
    expect(draft.createdAt).toBe('2027-03-01T10:00:00.000Z');
    expect(draft.updatedAt).toBe('2027-03-01T10:05:00.000Z');
    expect(draft.target.title).toBe('Renamed');
    expect(draft.text).toBe('two');
  });

  it('round-trips photos with the save-to-roll flag, and keeps the text', async () => {
    await ComposerDraftStorage.setText(SESSION, fezTarget, 'with photo');
    await ComposerDraftStorage.setImages(SESSION, fezTarget, [
      {image: 'AAAA', _shouldSaveToRoll: true},
      {image: 'BBBB'},
    ]);
    expect(await ComposerDraftStorage.get(SESSION, ComposerDraftIDs.fez('z1'))).toEqual({
      text: 'with photo',
      images: [
        {image: 'AAAA', _shouldSaveToRoll: true},
        {image: 'BBBB', _shouldSaveToRoll: false},
      ],
    });
  });

  it('keeps a draft of only photos, and a text save does not drop its photos', async () => {
    await ComposerDraftStorage.setImages(SESSION, forumTarget, [{image: 'AAAA'}]);
    await ComposerDraftStorage.setText(SESSION, forumTarget, '');
    expect((await ComposerDraftStorage.get(SESSION, ComposerDraftIDs.forum('f1')))?.images).toHaveLength(1);
  });

  it('removes the photo files when the last photo and the text are gone', async () => {
    await ComposerDraftStorage.setImages(SESSION, forumTarget, [{image: 'AAAA'}]);
    expect(mockFiles.size).toBeGreaterThan(0);
    await ComposerDraftStorage.setImages(SESSION, forumTarget, []);
    expect(mockItems.size).toBe(0);
    expect(mockFiles.size).toBe(0);
  });

  it('skips a photo whose file is gone and still restores the text', async () => {
    await ComposerDraftStorage.setText(SESSION, forumTarget, 'keep me');
    await ComposerDraftStorage.setImages(SESSION, forumTarget, [{image: 'AAAA'}]);
    mockFiles.clear();
    expect(await ComposerDraftStorage.get(SESSION, ComposerDraftIDs.forum('f1'))).toEqual({
      text: 'keep me',
      images: [],
    });
  });

  it('lists only this session, newest first, skipping corrupt entries', async () => {
    jest.useFakeTimers();
    try {
      jest.setSystemTime(new Date('2027-03-01T10:00:00.000Z'));
      await ComposerDraftStorage.setText(SESSION, forumTarget, 'older');
      jest.setSystemTime(new Date('2027-03-01T11:00:00.000Z'));
      await ComposerDraftStorage.setText(SESSION, fezTarget, 'newer');
      await ComposerDraftStorage.setText('session-b', forumTarget, 'someone else');
    } finally {
      jest.useRealTimers();
    }
    mockItems.set(`COMPOSER_DRAFT_V1_${SESSION}_junk`, 'garbage');
    const drafts = await ComposerDraftStorage.list(SESSION);
    expect(drafts.map(d => d.text)).toEqual(['newer', 'older']);
  });

  it('remove deletes the index and the photos', async () => {
    await ComposerDraftStorage.setText(SESSION, forumTarget, 'hello');
    await ComposerDraftStorage.setImages(SESSION, forumTarget, [{image: 'AAAA'}]);
    await ComposerDraftStorage.remove(SESSION, ComposerDraftIDs.forum('f1'));
    expect(mockItems.size).toBe(0);
    expect(mockFiles.size).toBe(0);
  });

  it('removeAllForSession leaves other sessions alone', async () => {
    await ComposerDraftStorage.setText(SESSION, forumTarget, 'mine');
    await ComposerDraftStorage.setImages(SESSION, forumTarget, [{image: 'AAAA'}]);
    await ComposerDraftStorage.setText('session-b', forumTarget, 'theirs');
    await ComposerDraftStorage.setImages('session-b', forumTarget, [{image: 'BBBB'}]);
    await ComposerDraftStorage.removeAllForSession(SESSION);
    expect(await ComposerDraftStorage.list(SESSION)).toEqual([]);
    expect(await ComposerDraftStorage.list('session-b')).toHaveLength(1);
    expect(Array.from(mockFiles.keys()).every(file => file.includes('session-b'))).toBe(true);
    expect(mockFiles.size).toBeGreaterThan(0);
  });

  it('a save issued before a remove cannot land after it', async () => {
    const save = ComposerDraftStorage.setText(SESSION, forumTarget, 'late');
    const remove = ComposerDraftStorage.remove(SESSION, ComposerDraftIDs.forum('f1'));
    await Promise.all([save, remove]);
    expect(await ComposerDraftStorage.get(SESSION, ComposerDraftIDs.forum('f1'))).toBeNull();
  });
});
