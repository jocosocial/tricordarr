import {FezType} from '#src/Enums/FezType';
import {
  createIdempotencyKeyTracker,
  getFezContentFingerprint,
  getPostContentFingerprint,
} from '#src/Libraries/Network/IdempotencyKey';
import type {FezContentData, PostContentData} from '#src/Structs/ControllerStructs';

const makePost = (overrides: Partial<PostContentData> = {}): PostContentData => ({
  text: 'hello',
  images: [],
  postAsModerator: false,
  postAsTwitarrTeam: false,
  postAsCommunitySupport: false,
  ...overrides,
});

const makeTracker = () => {
  let counter = 0;
  return createIdempotencyKeyTracker(() => `key-${++counter}`);
};

describe('createIdempotencyKeyTracker', () => {
  it('returns the same key for the same fingerprint', () => {
    const tracker = makeTracker();
    const first = tracker.keyFor('a');
    expect(tracker.keyFor('a')).toBe(first);
    expect(tracker.keyFor('a')).toBe(first);
  });

  it('mints a new key when the fingerprint changes', () => {
    const tracker = makeTracker();
    const first = tracker.keyFor('a');
    const second = tracker.keyFor('b');
    expect(second).not.toBe(first);
    expect(tracker.keyFor('b')).toBe(second);
  });

  it('forces a new key after clear', () => {
    const tracker = makeTracker();
    const first = tracker.keyFor('a');
    tracker.clear();
    expect(tracker.keyFor('a')).not.toBe(first);
  });
});

describe('getPostContentFingerprint', () => {
  const base = getPostContentFingerprint('forum-1', makePost());

  it('is stable for identical input', () => {
    expect(getPostContentFingerprint('forum-1', makePost())).toBe(base);
  });

  it('changes with the text', () => {
    expect(getPostContentFingerprint('forum-1', makePost({text: 'other'}))).not.toBe(base);
  });

  it('changes with the images', () => {
    expect(getPostContentFingerprint('forum-1', makePost({images: [{filename: 'a.jpg'}]}))).not.toBe(base);
  });

  it('changes with the parent ID', () => {
    expect(getPostContentFingerprint('forum-2', makePost())).not.toBe(base);
  });

  it.each(['postAsModerator', 'postAsTwitarrTeam', 'postAsCommunitySupport'] as const)('changes with %s', flag => {
    expect(getPostContentFingerprint('forum-1', makePost({[flag]: true}))).not.toBe(base);
  });

  it('ignores an idempotencyKey already on the input', () => {
    expect(getPostContentFingerprint('forum-1', makePost({idempotencyKey: 'abc'}))).toBe(base);
  });

  it('does not depend on the key order of the input', () => {
    const reordered: PostContentData = {
      postAsCommunitySupport: false,
      postAsTwitarrTeam: false,
      postAsModerator: false,
      images: [],
      text: 'hello',
    };
    expect(getPostContentFingerprint('forum-1', reordered)).toBe(base);
  });

  it('drives the tracker to a new key when content changes', () => {
    const tracker = makeTracker();
    const first = tracker.keyFor(base);
    expect(tracker.keyFor(getPostContentFingerprint('forum-1', makePost()))).toBe(first);
    expect(tracker.keyFor(getPostContentFingerprint('forum-1', makePost({text: 'edited'})))).not.toBe(first);
  });
});

describe('getFezContentFingerprint', () => {
  const content: FezContentData = {
    fezType: FezType.personalEvent,
    title: 'Trivia',
    info: 'Bring a pencil',
    startTime: '2027-03-08T15:00:00.000Z',
    endTime: '2027-03-08T15:30:00.000Z',
    location: 'Lido',
    minCapacity: 0,
    maxCapacity: 0,
    initialUsers: [],
  };

  it('is the same for the same content, whatever key rides along', () => {
    expect(getFezContentFingerprint({...content, idempotencyKey: 'a'})).toBe(
      getFezContentFingerprint({...content, idempotencyKey: 'b'}),
    );
  });

  it('changes with fields the server does not compare, such as the time and the guests', () => {
    const base = getFezContentFingerprint(content);
    expect(getFezContentFingerprint({...content, startTime: '2027-03-08T16:00:00.000Z'})).not.toBe(base);
    expect(getFezContentFingerprint({...content, location: 'Pool'})).not.toBe(base);
    expect(getFezContentFingerprint({...content, initialUsers: ['user-1']})).not.toBe(base);
    expect(getFezContentFingerprint({...content, fezType: FezType.privateEvent})).not.toBe(base);
  });
});
