import {UserAccessLevel} from '#src/Enums/UserAccessLevel';
import {
  ADMIN_LISTED_ACCESS_LEVELS,
  getAdminAccessLevelListEndpoint,
  getFeedbackReportCacheKeys,
  getHuntAdminCacheKeys,
  getScheduleLogCacheKeys,
  getUserRoleListCacheKeys,
} from '#src/Queries/Admin/AdminCacheKeys';
import {getEventCacheKeys, getEventEndpoint} from '#src/Queries/Events/EventCacheKeys';
import {
  FEZ_FAVORITE_FILTERABLE_ENDPOINTS,
  FEZ_LIST_ENDPOINTS,
  FEZ_NON_JOINED_LIST_ENDPOINTS,
  getFezEndpoint,
  getFezListCacheKeys,
  getFezListEndpoint,
} from '#src/Queries/Fez/FezCacheKeys';
import {
  FORUM_SEARCH_DATA_ENDPOINTS,
  getForumCacheKeys,
  getForumCategoryEndpoint,
  getForumPinnedPostsEndpoint,
  getForumPostEndpoint,
  getForumRelationEndpoint,
  getForumThreadByPostEndpoint,
  getForumThreadEndpoint,
  isForumCategoryEndpoint,
  isForumThreadByPostEndpoint,
} from '#src/Queries/Forum/ForumCacheKeys';
import {
  getPerformerEndpoint,
  getPerformerListEndpoint,
  isPerformerDetailEndpoint,
  PERFORMER_SELF_ENDPOINT,
} from '#src/Queries/Performer/PerformerCacheKeys';
import {
  getUserFindEndpoint,
  getUserMatchEndpoint,
  isUserSearchEndpoint,
  USER_RELATION_ENDPOINTS,
} from '#src/Queries/User/UserCacheKeys';

/**
 * These strings are the first element of every query key the app has persisted to disk and the prefix
 * every reducer matches on. A builder drifting from them silently splits a reducer's writes from the
 * query's reads, so the exact values are pinned here.
 */
describe('endpoint builders keep the keys the queries have always used', () => {
  it('builds the fez endpoints', () => {
    expect(getFezEndpoint('abc')).toBe('/fez/abc');
    expect(FEZ_LIST_ENDPOINTS).toEqual(['/fez/joined', '/fez/owner', '/fez/open', '/fez/former']);
    expect(FEZ_NON_JOINED_LIST_ENDPOINTS).toEqual(['/fez/owner', '/fez/open', '/fez/former']);
    expect(FEZ_FAVORITE_FILTERABLE_ENDPOINTS).toEqual(['/fez/joined', '/fez/owner']);
    expect(FEZ_LIST_ENDPOINTS).toEqual((['joined', 'owner', 'open', 'former'] as const).map(getFezListEndpoint));
    expect(getFezListCacheKeys()).toEqual(FEZ_LIST_ENDPOINTS.map(endpoint => [endpoint]));
  });

  it('builds the forum endpoints', () => {
    expect(getForumThreadEndpoint('f1')).toBe('/forum/f1');
    expect(getForumThreadByPostEndpoint(12)).toBe('/forum/post/12/forum');
    expect(getForumPinnedPostsEndpoint('f1')).toBe('/forum/f1/pinnedposts');
    expect(getForumPostEndpoint(12)).toBe('/forum/post/12');
    expect(getForumCategoryEndpoint('c1')).toBe('/forum/categories/c1');
    expect(FORUM_SEARCH_DATA_ENDPOINTS).toEqual([
      '/forum/search',
      '/forum/favorites',
      '/forum/mutes',
      '/forum/unread',
      '/forum/owner',
      '/forum/recent',
    ]);
    for (const relation of ['owner', 'favorites', 'mutes', 'recent', 'unread']) {
      expect(FORUM_SEARCH_DATA_ENDPOINTS).toContain(getForumRelationEndpoint(relation));
    }
  });

  it('builds the event, performer and user endpoints', () => {
    expect(getEventEndpoint('e1')).toBe('/events/e1');
    expect(getPerformerEndpoint('p1')).toBe('/performer/p1');
    expect(getPerformerListEndpoint('official')).toBe('/performer/official');
    expect(getUserFindEndpoint('bob')).toBe('/users/find/bob');
    expect(getUserMatchEndpoint('bo')).toBe('/users/match/allnames/bo');
    expect(USER_RELATION_ENDPOINTS.favorite).toBe('/users/favorites');
  });
});

describe('endpoint classifiers', () => {
  it('tells a post-addressed thread from other forum endpoints', () => {
    expect(isForumThreadByPostEndpoint(getForumThreadByPostEndpoint(12))).toBe(true);
    expect(isForumThreadByPostEndpoint(getForumPostEndpoint(12))).toBe(false);
    expect(isForumThreadByPostEndpoint(getForumThreadEndpoint('f1'))).toBe(false);
    expect(isForumThreadByPostEndpoint(getForumPinnedPostsEndpoint('f1'))).toBe(false);
  });

  it('tells a category thread list from the category list', () => {
    expect(isForumCategoryEndpoint(getForumCategoryEndpoint('c1'))).toBe(true);
    expect(isForumCategoryEndpoint('/forum/categories')).toBe(false);
  });

  it('tells a performer detail from a performer list', () => {
    expect(isPerformerDetailEndpoint(PERFORMER_SELF_ENDPOINT)).toBe(true);
    expect(isPerformerDetailEndpoint(getPerformerEndpoint('p1'))).toBe(true);
    expect(isPerformerDetailEndpoint(getPerformerListEndpoint('official'))).toBe(false);
    expect(isPerformerDetailEndpoint(getPerformerListEndpoint('shadow'))).toBe(false);
    expect(isPerformerDetailEndpoint(getEventEndpoint('e1'))).toBe(false);
  });

  it('recognises the transient user searches', () => {
    expect(isUserSearchEndpoint(getUserMatchEndpoint('bo'))).toBe(true);
    expect(isUserSearchEndpoint(getUserFindEndpoint('bob'))).toBe(true);
    expect(isUserSearchEndpoint(USER_RELATION_ENDPOINTS.favorite)).toBe(false);
  });
});

describe('key lists', () => {
  it('lists the event caches', () => {
    expect(getEventCacheKeys()).toEqual([['/events']]);
    expect(getEventCacheKeys({eventID: 'e1'})).toEqual([['/events'], ['/events/e1']]);
  });

  it('lists the forum caches without the post and category lists', () => {
    expect(getForumCacheKeys()).toEqual(FORUM_SEARCH_DATA_ENDPOINTS.map(endpoint => [endpoint]));
    expect(getForumCacheKeys({forumID: 'f1', categoryID: 'c1'})).toContainEqual(['/forum/f1']);
    expect(getForumCacheKeys({forumID: 'f1', categoryID: 'c1'})).toContainEqual(['/forum/categories/c1']);
  });

  it('lists the admin caches', () => {
    expect(getUserRoleListCacheKeys('shutternaut')).toEqual([
      ['/admin/userroles/shutternaut'],
      ['/users/userrole/shutternaut'],
    ]);
    expect(getHuntAdminCacheKeys()).toEqual([['/hunts']]);
    expect(getHuntAdminCacheKeys('h1')).toEqual([['/hunts'], ['/hunts/h1'], ['/hunts/h1/admin']]);
    expect(getFeedbackReportCacheKeys('7')).toEqual([['/admin/feedback/reports'], ['/admin/feedback/report/7']]);
    expect(getScheduleLogCacheKeys()).toEqual([['/admin/schedule/viewlog']]);
  });

  it('gives every listed access level its own list endpoint', () => {
    const endpoints = ADMIN_LISTED_ACCESS_LEVELS.map(getAdminAccessLevelListEndpoint);
    expect(endpoints).toEqual(['/admin/moderators', '/admin/twitarrteam', '/admin/tho']);
    expect(getAdminAccessLevelListEndpoint(UserAccessLevel.verified)).toBeUndefined();
  });
});
