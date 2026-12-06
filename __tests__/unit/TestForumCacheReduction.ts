import type {InfiniteData} from '@tanstack/react-query';

import {ForumSort, ForumSortDirection} from '#src/Enums/ForumSortFilter';
import {LikeType} from '#src/Enums/LikeType';
import {
  adjustCategoryThreadCount,
  compareCategoryForumListData,
  compareForumListData,
  extractSortParams,
  getApiDefaultSort,
  getEffectiveDirection,
  getLegacyLikeCount,
  getUserLegacyReactions,
  insertThreadIntoCategoryPages,
  removeThreadFromPages,
  withPostContent,
  withPostDetailReactions,
  withPostReactions,
  withReaction,
  withThreadCategory,
  withUserLegacyReactions,
} from '#src/Libraries/Forum/ForumCacheReduction';
import type {
  CategoryData,
  ForumListData,
  PostData,
  PostDetailData,
  ReactionData,
  UserHeader,
} from '#src/Structs/ControllerStructs';

const me: UserHeader = {userID: 'me', username: 'sam'};
const other: UserHeader = {userID: 'other', username: 'heidi'};
const LIKE = '👍';
const LAUGH = '😆';
const LOVE = '❤️';
const CUSTOM = '🎉';

const emojiOf = (reactions: ReactionData[]) => reactions.map(r => r.reaction);
const usersOf = (reactions: ReactionData[], emoji: string) =>
  reactions.find(r => r.reaction === emoji)?.users.map(u => u.userID);

describe('withReaction', () => {
  it('adds a reaction as a new group', () => {
    const result = withReaction([], me, LikeType.like, true);
    expect(result).toEqual([{reaction: LIKE, users: [me]}]);
  });

  it('joins an existing group after the earlier users', () => {
    const result = withReaction([{reaction: LIKE, users: [other]}], me, LikeType.like, true);
    expect(usersOf(result, LIKE)).toEqual(['other', 'me']);
  });

  it('replaces the user other legacy reaction, leaving other users and custom emoji', () => {
    const start: ReactionData[] = [
      {reaction: LIKE, users: [me, other]},
      {reaction: CUSTOM, users: [me]},
    ];
    const result = withReaction(start, me, LikeType.love, true);
    expect(usersOf(result, LIKE)).toEqual(['other']);
    expect(usersOf(result, LOVE)).toEqual(['me']);
    expect(usersOf(result, CUSTOM)).toEqual(['me']);
  });

  it('removing drops only that reaction and an emptied group', () => {
    const start: ReactionData[] = [
      {reaction: LIKE, users: [me]},
      {reaction: LAUGH, users: [other]},
    ];
    const result = withReaction(start, me, LikeType.like, false);
    expect(emojiOf(result)).toEqual([LAUGH]);
  });

  it('returns the same array when nothing changes', () => {
    const start: ReactionData[] = [{reaction: LIKE, users: [me]}];
    expect(withReaction(start, me, LikeType.like, true)).toBe(start);
    expect(withReaction(start, me, LikeType.laugh, false)).toBe(start);
  });

  it('does not mutate its input', () => {
    const start: ReactionData[] = [{reaction: LIKE, users: [me]}];
    withReaction(start, me, LikeType.love, true);
    expect(start).toEqual([{reaction: LIKE, users: [me]}]);
  });
});

describe('withUserLegacyReactions', () => {
  it('restores exactly the held set, undoing a replace', () => {
    const afterReplace = withReaction([{reaction: LIKE, users: [me]}], me, LikeType.love, true);
    const restored = withUserLegacyReactions(afterReplace, me, [LikeType.like]);
    expect(emojiOf(restored)).toEqual([LIKE]);
    expect(usersOf(restored, LIKE)).toEqual(['me']);
  });

  it('can clear every legacy reaction', () => {
    expect(withUserLegacyReactions([{reaction: LIKE, users: [me]}], me, [])).toEqual([]);
  });
});

describe('getUserLegacyReactions and getLegacyLikeCount', () => {
  const reactions: ReactionData[] = [
    {reaction: LAUGH, users: [me, other]},
    {reaction: LIKE, users: [me]},
    {reaction: CUSTOM, users: [me, other]},
  ];

  it('lists the viewer legacy reactions in Swiftarr userLike order', () => {
    expect(getUserLegacyReactions(reactions, 'me')).toEqual([LikeType.like, LikeType.laugh]);
  });

  it('counts only the three legacy emoji', () => {
    expect(getLegacyLikeCount(reactions)).toBe(3);
  });
});

const makePost = (overrides: Partial<PostData> = {}): PostData => ({
  postID: 1,
  createdAt: '2026-01-01T00:00:00Z',
  author: other,
  text: 'hi',
  isBookmarked: false,
  likeCount: 0,
  reactions: [],
  reactionRevision: 3,
  ...overrides,
});

const makeDetail = (overrides: Partial<PostDetailData> = {}): PostDetailData => ({
  postID: 1,
  forumID: 'f1',
  createdAt: '2026-01-01T00:00:00Z',
  author: other,
  text: 'hi',
  isBookmarked: false,
  laughs: [],
  likes: [],
  loves: [],
  reactions: [],
  reactionRevision: 3,
  ...overrides,
});

describe('withPostReactions', () => {
  it('derives likeCount and userLike for the viewer', () => {
    const result = withPostReactions(makePost(), 'me', [{reaction: LOVE, users: [me, other]}]);
    expect(result.likeCount).toBe(2);
    expect(result.userLike).toBe(LikeType.love);
  });

  it('ignores a response older than the cached snapshot', () => {
    const post = makePost({reactionRevision: 5});
    expect(withPostReactions(post, 'me', [{reaction: LIKE, users: [me]}], 4)).toBe(post);
  });

  it('takes the revision of a newer response', () => {
    expect(withPostReactions(makePost(), 'me', [], 9).reactionRevision).toBe(9);
  });

  it('returns the same post when the reactions are unchanged', () => {
    const post = makePost();
    expect(withPostReactions(post, 'me', post.reactions)).toBe(post);
  });
});

describe('withPostDetailReactions', () => {
  it('fills the legacy user lists and userLike', () => {
    const result = withPostDetailReactions(makeDetail(), 'me', [
      {reaction: LIKE, users: [other]},
      {reaction: LAUGH, users: [me]},
    ]);
    expect(result.likes.map(u => u.userID)).toEqual(['other']);
    expect(result.laughs.map(u => u.userID)).toEqual(['me']);
    expect(result.loves).toEqual([]);
    expect(result.userLike).toBe(LikeType.laugh);
  });
});

const makeThread = (overrides: Partial<ForumListData> = {}): ForumListData => ({
  forumID: 'f',
  categoryID: 'c',
  creator: me,
  title: 'B',
  postCount: 1,
  readCount: 1,
  createdAt: '2026-01-02T00:00:00Z',
  lastPostAt: '2026-01-03T00:00:00Z',
  isLocked: false,
  isFavorite: false,
  isMuted: false,
  isPinned: false,
  ...overrides,
});

describe('getApiDefaultSort and getEffectiveDirection', () => {
  it('knows the default sort of each endpoint', () => {
    expect(getApiDefaultSort('/forum/owner')).toBe(ForumSort.title);
    expect(getApiDefaultSort('/forum/favorites')).toBe(ForumSort.update);
    expect(getApiDefaultSort('/forum/categories/1', true)).toBe(ForumSort.event);
    expect(getApiDefaultSort('/forum/categories/1', false, ForumSort.create)).toBe(ForumSort.create);
  });

  it('defaults title and event ascending, update and create descending', () => {
    expect(getEffectiveDirection(ForumSort.title)).toBe(ForumSortDirection.ascending);
    expect(getEffectiveDirection(ForumSort.update)).toBe(ForumSortDirection.descending);
    expect(getEffectiveDirection(ForumSort.update, ForumSortDirection.ascending)).toBe(ForumSortDirection.ascending);
  });
});

describe('compareForumListData', () => {
  it('orders by the chosen field', () => {
    const a = makeThread({title: 'A', lastPostAt: '2026-01-05T00:00:00Z'});
    const b = makeThread({title: 'B', lastPostAt: '2026-01-04T00:00:00Z'});
    expect(compareForumListData(a, b, ForumSort.title)).toBeLessThan(0);
    expect(compareForumListData(a, b, ForumSort.update)).toBeGreaterThan(0);
  });

  it('breaks event ties by title', () => {
    const a = makeThread({title: 'A', eventTime: 'x'});
    const b = makeThread({title: 'B', eventTime: 'x'});
    expect(compareForumListData(a, b, ForumSort.event)).toBeLessThan(0);
  });
});

describe('compareCategoryForumListData', () => {
  it('puts muted last and pinned first before the field sort', () => {
    const plain = makeThread({title: 'A'});
    const pinned = makeThread({title: 'Z', isPinned: true});
    const muted = makeThread({title: 'A', isMuted: true});
    const sort = (list: ForumListData[]) =>
      [...list].sort((x, y) => compareCategoryForumListData(x, y, ForumSort.title, ForumSortDirection.ascending));
    expect(sort([plain, pinned, muted])).toEqual([muted, pinned, plain]);
  });

  it('flips the field sort with the direction', () => {
    const a = makeThread({title: 'A'});
    const b = makeThread({title: 'B'});
    expect(compareCategoryForumListData(a, b, ForumSort.title, ForumSortDirection.descending)).toBeGreaterThan(0);
  });
});

describe('extractSortParams', () => {
  it('prefers the query params, then the user defaults, then the endpoint default', () => {
    const key = ['/forum/recent', {sort: ForumSort.title, order: ForumSortDirection.descending}];
    expect(extractSortParams(key, '/forum/recent', {sort: ForumSort.create})).toEqual({
      sort: ForumSort.title,
      direction: ForumSortDirection.descending,
    });
    expect(extractSortParams(['/forum/recent', {}], '/forum/recent', {sort: ForumSort.create})).toEqual({
      sort: ForumSort.create,
      direction: ForumSortDirection.descending,
    });
    expect(extractSortParams(['/forum/recent'], '/forum/recent', {})).toEqual({
      sort: ForumSort.update,
      direction: ForumSortDirection.descending,
    });
  });
});

describe('thread list rules for deleting and moving a thread', () => {
  const accessor = {
    get: (page: CategoryData) => page.forumThreads,
    set: (page: CategoryData, items: ForumListData[]) => ({...page, forumThreads: items}),
  };
  const makeCategory = (id: string, titles: string[], total = titles.length): InfiniteData<CategoryData> => ({
    pageParams: [undefined],
    pages: [
      {
        categoryID: id,
        title: id,
        purpose: '',
        isRestricted: false,
        isEventCategory: false,
        forumThreads: titles.map(title => makeThread({forumID: `f-${title}`, categoryID: id, title})),
        paginator: {total, start: 0, limit: 50},
      },
    ],
  });
  const titles = (data: InfiniteData<CategoryData>) =>
    data.pages.flatMap(page => (page.forumThreads ?? []).map(thread => thread.title));
  const byTitle = (a: ForumListData, b: ForumListData) => a.title.localeCompare(b.title);

  it('removeThreadFromPages drops the row and lowers the total once', () => {
    const data = makeCategory('c', ['A', 'B', 'C']);
    const result = removeThreadFromPages(data, accessor, 'f-B');
    expect(titles(result)).toEqual(['A', 'C']);
    expect(result.pages[0].paginator.total).toBe(2);
    expect(data.pages[0].paginator.total).toBe(3);
  });

  it('removeThreadFromPages is a no-op when the list does not hold the thread', () => {
    const data = makeCategory('c', ['A']);
    expect(removeThreadFromPages(data, accessor, 'f-Z')).toBe(data);
  });

  it('insertThreadIntoCategoryPages inserts at the sorted position and raises the total', () => {
    const data = makeCategory('c', ['A', 'C']);
    const result = insertThreadIntoCategoryPages(data, accessor, makeThread({forumID: 'f-B', title: 'B'}), byTitle);
    expect(titles(result)).toEqual(['A', 'B', 'C']);
    expect(result.pages[0].paginator.total).toBe(3);
  });

  it('insertThreadIntoCategoryPages leaves a row that sorts past an unloaded page, but raises the total', () => {
    const data = makeCategory('c', ['A', 'B'], 10);
    const result = insertThreadIntoCategoryPages(data, accessor, makeThread({forumID: 'f-Z', title: 'Z'}), byTitle);
    expect(titles(result)).toEqual(['A', 'B']);
    expect(result.pages[0].paginator.total).toBe(11);
  });

  it('insertThreadIntoCategoryPages is a no-op for a thread the list already holds', () => {
    const data = makeCategory('c', ['A', 'B']);
    expect(insertThreadIntoCategoryPages(data, accessor, makeThread({forumID: 'f-B', title: 'B'}), byTitle)).toBe(data);
  });

  it('insertThreadIntoCategoryPages only raises the total when the thread was in no cache', () => {
    const data = makeCategory('c', ['A']);
    const result = insertThreadIntoCategoryPages(data, accessor, undefined, byTitle);
    expect(titles(result)).toEqual(['A']);
    expect(result.pages[0].paginator.total).toBe(2);
  });

  it('adjustCategoryThreadCount changes one category and clamps at zero', () => {
    const categories = [makeCategory('c1', [], 5).pages[0], makeCategory('c2', [], 0).pages[0]];
    const result = adjustCategoryThreadCount(categories, 'c1', -1);
    expect(result.map(category => category.paginator.total)).toEqual([4, 0]);
    expect(adjustCategoryThreadCount(categories, 'c2', -1)[1].paginator.total).toBe(0);
    expect(adjustCategoryThreadCount(categories, 'missing', 1)).toBe(categories);
  });

  it('withThreadCategory changes the category and keeps the reference when unchanged', () => {
    const thread = makeThread({categoryID: 'c1'});
    expect(withThreadCategory(thread, 'c2').categoryID).toBe('c2');
    expect(withThreadCategory(thread, 'c1')).toBe(thread);
  });

  it('withPostContent swaps text and images and keeps the reference when unchanged', () => {
    const post = {postID: 1, text: 'real', images: ['a.jpg']} as PostData;
    expect(withPostContent(post, 'masked', undefined)).toMatchObject({text: 'masked', images: undefined});
    expect(withPostContent(post, 'real', post.images)).toBe(post);
  });
});
