import type {InfiniteData} from '@tanstack/react-query';

import {FezType} from '#src/Enums/FezType';
import {FezVisibility} from '#src/Enums/FezVisibility';
import {
  insertFezAtStart,
  insertFezSorted,
  joinedSortComparator,
  listParamsAreFavoritesOnly,
  listParamsIncludeFez,
  listParamsIncludeFezType,
  membershipChangeHidesFez,
  removeFezFromPages,
  startTimeAscComparator,
  withFezPostContent,
  withFezPostReactions,
  withoutFezParticipant,
  withoutFezPost,
} from '#src/Libraries/Fez/FezCacheReduction';
import type {FezData, FezListData, FezPostData, ReactionData, UserHeader} from '#src/Structs/ControllerStructs';

const owner: UserHeader = {userID: 'owner', username: 'heidi'};
const guest: UserHeader = {userID: 'guest', username: 'james'};

const makePost = (postID: number, text = `post ${postID}`): FezPostData => ({
  postID,
  author: owner,
  text,
  timestamp: '2026-01-01T00:00:00Z',
  reactions: [],
  reactionRevision: 0,
});

const makeFez = (fezID: string, overrides: Partial<FezData> = {}): FezData => ({
  fezID,
  owner,
  fezType: FezType.activity,
  visibility: FezVisibility.public,
  title: `Fez ${fezID}`,
  info: '',
  participantCount: 2,
  minParticipants: 0,
  maxParticipants: 0,
  cancelled: false,
  lastModificationTime: '2026-01-01T00:00:00Z',
  ...overrides,
});

const makeList = (fezzes: FezData[], total = fezzes.length): InfiniteData<FezListData> => ({
  pageParams: [undefined],
  pages: [{fezzes, paginator: {total, start: 0, limit: 50}}],
});

const ids = (data: InfiniteData<FezListData>) => data.pages.flatMap(page => page.fezzes.map(fez => fez.fezID));

describe('listParamsIncludeFezType', () => {
  it('accepts any fez for a cache with no params', () => {
    expect(listParamsIncludeFezType(undefined, FezType.activity)).toBe(true);
    expect(listParamsIncludeFezType({}, FezType.closed)).toBe(true);
  });

  it('honors the type, excludetype and lfgtypes params', () => {
    expect(listParamsIncludeFezType({type: [FezType.activity]}, FezType.activity)).toBe(true);
    expect(listParamsIncludeFezType({type: FezType.closed}, FezType.activity)).toBe(false);
    expect(listParamsIncludeFezType({excludetype: [FezType.privateEvent]}, FezType.privateEvent)).toBe(false);
    expect(listParamsIncludeFezType({excludetype: FezType.privateEvent}, FezType.activity)).toBe(true);
    expect(listParamsIncludeFezType({lfgtypes: true}, FezType.activity)).toBe(true);
    expect(listParamsIncludeFezType({lfgtypes: true}, FezType.closed)).toBe(false);
  });
});

describe('listParamsIncludeFez', () => {
  it('aligns the 0-based cruiseday param with the 1-based cruise day', () => {
    const fez = makeFez('a');
    expect(listParamsIncludeFez({cruiseday: 0}, fez, 1)).toBe(true);
    expect(listParamsIncludeFez({cruiseday: '2'}, fez, 3)).toBe(true);
    expect(listParamsIncludeFez({cruiseday: 0}, fez, 2)).toBe(false);
  });

  it('does not filter by day when either side is unknown', () => {
    const fez = makeFez('a');
    expect(listParamsIncludeFez({cruiseday: 4}, fez, undefined)).toBe(true);
    expect(listParamsIncludeFez({}, fez, 2)).toBe(true);
  });

  it('still applies the type filter', () => {
    expect(listParamsIncludeFez({type: FezType.closed}, makeFez('a'), undefined)).toBe(false);
  });
});

describe('listParamsAreFavoritesOnly', () => {
  it('is true only for favorite=true, as a boolean or a string', () => {
    expect(listParamsAreFavoritesOnly({favorite: true})).toBe(true);
    expect(listParamsAreFavoritesOnly({favorite: 'true'})).toBe(true);
    expect(listParamsAreFavoritesOnly({favorite: false})).toBe(false);
    expect(listParamsAreFavoritesOnly({})).toBe(false);
    expect(listParamsAreFavoritesOnly(undefined)).toBe(false);
  });
});

describe('comparators', () => {
  it('startTimeAscComparator orders by start time, missing times first', () => {
    const early = makeFez('e', {startTime: '2026-01-01T10:00:00Z'});
    const late = makeFez('l', {startTime: '2026-01-01T12:00:00Z'});
    const none = makeFez('n');
    expect([late, none, early].sort(startTimeAscComparator)).toEqual([none, early, late]);
  });

  it('joinedSortComparator puts muted last, then the newest change first', () => {
    const member = {participants: [], waitingList: [], postCount: 0, readCount: 0};
    const old = makeFez('old', {
      lastModificationTime: '2026-01-01T00:00:00Z',
      members: {...member, isMuted: false, isFavorite: false},
    });
    const fresh = makeFez('fresh', {
      lastModificationTime: '2026-01-02T00:00:00Z',
      members: {...member, isMuted: false, isFavorite: false},
    });
    const muted = makeFez('muted', {
      lastModificationTime: '2026-01-03T00:00:00Z',
      members: {...member, isMuted: true, isFavorite: false},
    });
    expect([muted, old, fresh].sort(joinedSortComparator).map(fez => fez.fezID)).toEqual(['fresh', 'old', 'muted']);
  });
});

describe('list page helpers', () => {
  it('removeFezFromPages lowers the total by the rows removed', () => {
    const result = removeFezFromPages(makeList([makeFez('a'), makeFez('b')]), 'a');
    expect(ids(result)).toEqual(['b']);
    expect(result.pages[0].paginator.total).toBe(1);
  });

  it('removeFezFromPages leaves the total alone when the row is absent', () => {
    const result = removeFezFromPages(makeList([makeFez('a')], 5), 'zzz');
    expect(result.pages[0].paginator.total).toBe(5);
  });

  it('insertFezAtStart prepends and raises the total', () => {
    const result = insertFezAtStart(makeList([makeFez('a')]), makeFez('x'));
    expect(ids(result)).toEqual(['x', 'a']);
    expect(result.pages[0].paginator.total).toBe(2);
  });

  it('insertFezSorted inserts by the comparator and raises the total', () => {
    const a = makeFez('a', {startTime: '2026-01-01T10:00:00Z'});
    const c = makeFez('c', {startTime: '2026-01-01T14:00:00Z'});
    const b = makeFez('b', {startTime: '2026-01-01T12:00:00Z'});
    const result = insertFezSorted(makeList([a, c]), b, startTimeAscComparator);
    expect(ids(result)).toEqual(['a', 'b', 'c']);
    expect(result.pages[0].paginator.total).toBe(3);
  });
});

describe('withoutFezPost', () => {
  const chat = (): FezData =>
    makeFez('chat', {
      members: {
        participants: [owner],
        waitingList: [],
        postCount: 3,
        readCount: 3,
        paginator: {total: 3, start: 0, limit: 50},
        posts: [makePost(1), makePost(2), makePost(3)],
        isMuted: false,
        isFavorite: false,
      },
    });

  it('drops the post, lowers the counts and the paginator total', () => {
    const result = withoutFezPost(chat(), 2);
    expect(result.members?.posts?.map(post => post.postID)).toEqual([1, 3]);
    expect(result.members?.postCount).toBe(2);
    expect(result.members?.readCount).toBe(2);
    expect(result.members?.paginator?.total).toBe(2);
  });

  it('keeps unread posts unread', () => {
    const fez = chat();
    const result = withoutFezPost({...fez, members: {...fez.members!, readCount: 1}}, 3);
    expect(result.members?.postCount).toBe(2);
    expect(result.members?.readCount).toBe(1);
  });

  it('adjusts only the counts of a list entry that carries no posts', () => {
    const fez = chat();
    const entry: FezData = {...fez, members: {...fez.members!, posts: undefined, paginator: undefined}};
    const result = withoutFezPost(entry, 2);
    expect(result.members?.posts).toBeUndefined();
    expect(result.members?.paginator).toBeUndefined();
    expect(result.members?.postCount).toBe(2);
  });

  it('leaves a fez without members alone', () => {
    const fez = makeFez('lfg');
    expect(withoutFezPost(fez, 1)).toBe(fez);
  });

  it('does not mutate its input', () => {
    const fez = chat();
    withoutFezPost(fez, 2);
    expect(fez.members?.posts).toHaveLength(3);
    expect(fez.members?.postCount).toBe(3);
  });
});

describe('withoutFezParticipant', () => {
  const event = (): FezData =>
    makeFez('event', {
      fezType: FezType.privateEvent,
      participantCount: 3,
      members: {
        participants: [owner, guest],
        waitingList: [],
        postCount: 0,
        readCount: 0,
        isMuted: false,
        isFavorite: false,
      },
    });

  it('removes the participant and lowers the count', () => {
    const result = withoutFezParticipant(event(), 'guest');
    expect(result.members?.participants.map(user => user.userID)).toEqual(['owner']);
    expect(result.participantCount).toBe(2);
  });

  it('is idempotent: a user no longer listed does not lower the count again', () => {
    const once = withoutFezParticipant(event(), 'guest');
    expect(withoutFezParticipant(once, 'guest')).toBe(once);
  });

  it('removes a waitlisted user and lowers the count', () => {
    const fez = event();
    const waiting: FezData = {...fez, members: {...fez.members!, participants: [owner], waitingList: [guest]}};
    const result = withoutFezParticipant(waiting, 'guest');
    expect(result.members?.waitingList).toEqual([]);
    expect(result.participantCount).toBe(2);
  });

  it('lowers the count of a fez the viewer has not joined, never below zero', () => {
    const fez = makeFez('event', {participantCount: 1});
    expect(withoutFezParticipant(fez, 'guest').participantCount).toBe(0);
    expect(withoutFezParticipant(makeFez('event', {participantCount: 0}), 'guest').participantCount).toBe(0);
  });
});

describe('withFezPostContent', () => {
  const chat = (): FezData =>
    makeFez('chat', {
      members: {
        participants: [owner],
        waitingList: [],
        postCount: 2,
        readCount: 2,
        posts: [makePost(1), {...makePost(2), image: 'two.jpg'}],
        isMuted: false,
        isFavorite: false,
      },
    });

  it('replaces the text and image of the one post', () => {
    const fez = chat();
    const result = withFezPostContent(fez, 2, 'Post is under moderator review.', undefined);
    expect(result.members?.posts?.[1]).toMatchObject({text: 'Post is under moderator review.', image: undefined});
    expect(result.members?.posts?.[0]).toBe(fez.members?.posts?.[0]);
  });

  it('returns the same reference when the fez does not hold the post', () => {
    const fez = chat();
    expect(withFezPostContent(fez, 99, 'x', undefined)).toBe(fez);
    const lfg = makeFez('lfg');
    expect(withFezPostContent(lfg, 1, 'x', undefined)).toBe(lfg);
  });
});

describe('withFezPostReactions', () => {
  const thumbs: ReactionData = {reaction: '👍', users: [guest]};
  const chat = (revision = 3): FezData =>
    makeFez('chat', {
      members: {
        participants: [owner, guest],
        waitingList: [],
        postCount: 2,
        readCount: 1,
        posts: [makePost(1), {...makePost(2), reactionRevision: revision}],
        isMuted: false,
        isFavorite: false,
      },
    });

  it('changes only the matching post and leaves the counts alone', () => {
    const fez = chat();
    const result = withFezPostReactions(fez, 2, reactions => [...reactions, thumbs]);
    expect(result.members?.posts?.[1].reactions).toEqual([thumbs]);
    expect(result.members?.posts?.[1].reactionRevision).toBe(3);
    expect(result.members?.posts?.[0]).toBe(fez.members?.posts?.[0]);
    expect(result.members?.postCount).toBe(2);
    expect(result.members?.readCount).toBe(1);
  });

  it('takes a newer server snapshot with its revision, even an empty one', () => {
    const result = withFezPostReactions(chat(), 2, () => [], 4);
    expect(result.members?.posts?.[1].reactions).toEqual([]);
    expect(result.members?.posts?.[1].reactionRevision).toBe(4);
  });

  it('ignores a snapshot older than the cached one', () => {
    const fez = chat(5);
    expect(withFezPostReactions(fez, 2, () => [thumbs], 4)).toBe(fez);
  });

  it('returns the same fez when it does not hold the post or nothing changes', () => {
    const fez = chat();
    expect(withFezPostReactions(fez, 99, () => [thumbs])).toBe(fez);
    expect(withFezPostReactions(fez, 2, reactions => reactions)).toBe(fez);
    const withoutMembers = makeFez('none');
    expect(withFezPostReactions(withoutMembers, 2, () => [thumbs])).toBe(withoutMembers);
  });
});

describe('membershipChangeHidesFez', () => {
  const members = {participants: [], waitingList: [], postCount: 0, readCount: 0} as unknown as FezData['members'];

  it('hides a seamail the user left', () => {
    expect(membershipChangeHidesFez(makeFez('a', {fezType: FezType.open}), 'unjoin')).toBe(true);
  });

  it('keeps a seamail when someone else was removed from it', () => {
    expect(membershipChangeHidesFez(makeFez('a', {fezType: FezType.open, members}))).toBe(false);
    expect(membershipChangeHidesFez(makeFez('a', {fezType: FezType.open}))).toBe(false);
  });

  it('hides a private event the user is no longer in', () => {
    expect(membershipChangeHidesFez(makeFez('a', {fezType: FezType.privateEvent}), 'unjoin')).toBe(true);
    expect(membershipChangeHidesFez(makeFez('a', {fezType: FezType.privateEvent, members}))).toBe(false);
  });

  it('hides a private event a moderator left, though they still get its members', () => {
    expect(membershipChangeHidesFez(makeFez('a', {fezType: FezType.privateEvent, members}), 'unjoin')).toBe(true);
  });

  it('keeps an LFG the user left', () => {
    expect(membershipChangeHidesFez(makeFez('a'), 'unjoin')).toBe(false);
  });
});
