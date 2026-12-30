import {findFocusedRoute, getStateFromPath} from '@react-navigation/native';

import {ReportType} from '#src/Enums/ReportType';
import {AppPaths} from '#src/Libraries/AppPaths';
import {externalLinkPath, redirectMovedLink, resolveInAppLink, stripAppOnlyParams} from '#src/Libraries/InAppLink';
import {navigationLinking} from '#src/Libraries/Linking';
import {isClosedReportsParam} from '#src/Libraries/Moderation/ModerationStateContext';
import {getModerateScreenPath} from '#src/Libraries/ModerationNavigation';
import {isRouteOfLink} from '#src/Navigation/Split/useIsOpenPath';
import {CommonStackComponents} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {ForumStackComponents} from '#src/Navigation/Stacks/Forum/ForumStackComponents';
import {LfgStackComponents} from '#src/Navigation/Stacks/Lfg/LfgStackComponents';

const UUID = '0b7a5a52-1c2e-4b9a-9d6e-3f1f0c2a7b11';

describe('redirectMovedLink', () => {
  it.each([
    'privateevent/list',
    '/privateevent/list?onlynew=true',
    'events?onlyNew=true',
    'events?setPersonalFilter=true&onlyNew=true',
  ])('opens %s as unread private events in Seamail', path => {
    expect(resolveInAppLink(path)).toMatchObject({
      screen: CommonStackComponents.seamailListScreen,
      params: {onlyNew: true, chatCategory: 'privateEvent'},
    });
    expect(externalLinkPath(path)).toContain('seamail?onlyNew=true&chatCategory=privateEvent');
  });

  it('keeps noDrawer', () => {
    expect(redirectMovedLink('events?onlyNew=true&noDrawer=true')).toBe(
      'seamail?onlyNew=true&chatCategory=privateEvent&noDrawer=true',
    );
  });

  it.each(['events', 'events?cruiseDay=2&setPersonalFilter=true', 'events?onlyNew=false', `privateevent/${UUID}`])(
    'leaves %s alone',
    path => {
      expect(redirectMovedLink(path)).toBe(path);
    },
  );
});

describe('resolveInAppLink', () => {
  it('opens the LFG list, not a detail screen, for list paths', () => {
    expect(resolveInAppLink('lfg/joined')).toMatchObject({
      screen: LfgStackComponents.lfgListScreen,
      params: {endpoint: 'joined'},
      pushable: false,
    });
    expect(resolveInAppLink('lfg/owned')).toMatchObject({
      screen: LfgStackComponents.lfgListScreen,
      params: {endpoint: 'owner'},
    });
    expect(resolveInAppLink('lfg')?.screen).toBe(LfgStackComponents.lfgListScreen);
  });

  it('pushes LFG detail and chat for UUIDs', () => {
    expect(resolveInAppLink(`lfg/${UUID}`)).toMatchObject({
      screen: CommonStackComponents.lfgScreen,
      params: {fezID: UUID},
      pushable: true,
    });
    expect(resolveInAppLink(`lfg/${UUID}/chat`)).toMatchObject({
      screen: CommonStackComponents.lfgChatScreen,
      params: {fezID: UUID},
      pushable: true,
    });
  });

  it('tells forum/search from forum/<uuid>', () => {
    expect(resolveInAppLink('forum/search')?.screen).toBe(CommonStackComponents.forumThreadSearchScreen);
    expect(resolveInAppLink(`forum/${UUID}`)).toMatchObject({
      screen: CommonStackComponents.forumThreadScreen,
      params: {forumID: UUID},
    });
    expect(resolveInAppLink('forum/favorites')?.screen).toBe(ForumStackComponents.forumFavoritesScreen);
  });

  it('does not open a forum thread for a non-UUID ID', () => {
    expect(resolveInAppLink('forum/notauuid')?.screen).not.toBe(CommonStackComponents.forumThreadScreen);
  });

  it('keeps the numeric constraint on post IDs', () => {
    expect(resolveInAppLink('forumpost/edit/123')).toMatchObject({
      screen: CommonStackComponents.forumPostEditScreen,
      params: {postID: '123'},
      pushable: true,
    });
    expect(resolveInAppLink('forumpost/edit/abc')?.screen).not.toBe(CommonStackComponents.forumPostEditScreen);
  });

  it('decodes a Quartermaster query', () => {
    expect(resolveInAppLink('quartermaster?category=need&mine=true')).toMatchObject({
      screen: 'QuartermasterListScreen',
      params: {category: 'need', mine: true},
    });
  });

  it('ignores a notification account marker', () => {
    expect(resolveInAppLink(`lfg/${UUID}?account=abc`)).toMatchObject({
      screen: CommonStackComponents.lfgScreen,
      params: {fezID: UUID},
    });
  });
});

// Moved from TestModeration, which mocks @react-navigation/native.
describe('moderator deep links', () => {
  it('resolves hub, reports, and per-content moderate paths', () => {
    expect(resolveInAppLink('moderator')?.screen).toBe(CommonStackComponents.moderatorHomeScreen);
    expect(resolveInAppLink('reports')?.screen).toBe(CommonStackComponents.moderatorReportsScreen);
    expect(resolveInAppLink('reports/closed')).toMatchObject({
      screen: CommonStackComponents.moderatorReportsScreen,
      params: {closed: true},
    });
    expect(resolveInAppLink('moderate/forumpost/abc')).toMatchObject({
      screen: CommonStackComponents.moderateForumPostScreen,
      params: {id: 'abc'},
    });
    expect(resolveInAppLink('moderate/lfg/fez-1')).toMatchObject({
      screen: CommonStackComponents.moderateLfgScreen,
      params: {id: 'fez-1'},
    });
    expect(resolveInAppLink('moderator/guide')?.screen).toBe(CommonStackComponents.moderatorGuideScreen);
  });

  it('opens the one reports screen on Open or Closed from the old links', () => {
    expect(resolveInAppLink(AppPaths.moderatorReports(true))).toMatchObject({
      screen: CommonStackComponents.moderatorReportsScreen,
      params: {closed: true},
    });
    expect(resolveInAppLink(AppPaths.moderatorReports(false))?.screen).toBe(
      CommonStackComponents.moderatorReportsScreen,
    );
    expect(isClosedReportsParam(resolveInAppLink(AppPaths.moderatorReports(false))?.params?.closed)).toBe(false);
    expect(isClosedReportsParam(resolveInAppLink('reports/open')?.params?.closed)).toBe(false);
    expect(isClosedReportsParam(resolveInAppLink('reports/true')?.params?.closed)).toBe(true);
  });

  it('matches a report row to the moderate screen open beside it', () => {
    const link = resolveInAppLink(getModerateScreenPath(ReportType.forumPost, '42'));
    expect(isRouteOfLink({name: CommonStackComponents.moderateForumPostScreen, params: {id: '42'}}, link)).toBe(true);
    expect(isRouteOfLink({name: CommonStackComponents.moderateForumPostScreen, params: {id: '43'}}, link)).toBe(false);
    expect(isRouteOfLink({name: CommonStackComponents.moderateLfgScreen, params: {id: '42'}}, link)).toBe(false);
  });
});

describe('/fez', () => {
  it('is not a route: the site has no /fez pages, so a stray link is an unknown path', () => {
    expect(resolveInAppLink(`fez/${UUID}`)?.screen).not.toBe(CommonStackComponents.lfgScreen);
    expect(resolveInAppLink(`fez/${UUID}/chat`)?.screen).not.toBe(CommonStackComponents.lfgChatScreen);
  });
});

describe('stripAppOnlyParams', () => {
  it('removes elevation and the moderator intent and keeps everything else', () => {
    expect(stripAppOnlyParams(`forum/${UUID}?asPrivilegedUser=moderator&initialReadCount=3`)).toBe(
      `forum/${UUID}?initialReadCount=3`,
    );
    expect(stripAppOnlyParams(`tricordarr://lfg/${UUID}/edit?intent=moderate`)).toBe(`tricordarr://lfg/${UUID}/edit`);
    expect(stripAppOnlyParams('seamail?onlyNew=true&asPrivilegedUser=TwitarrTeam#top')).toBe(
      'seamail?onlyNew=true#top',
    );
  });

  it('leaves links without a query alone, and a similarly named param', () => {
    expect(stripAppOnlyParams('forum/search')).toBe('forum/search');
    expect(stripAppOnlyParams('forum/search?intentional=1&mAsPrivilegedUser=x')).toBe(
      'forum/search?intentional=1&mAsPrivilegedUser=x',
    );
  });

  it('removes a param whose key is percent-encoded or repeated', () => {
    expect(stripAppOnlyParams('forumpost/mentions?%61sPrivilegedUser=admin&asPrivilegedUser=moderator')).toBe(
      'forumpost/mentions',
    );
  });
});

describe('elevation from outside the app', () => {
  it('opens a thread, a mention list and an edit screen not elevated when the link comes from outside', () => {
    const external = (path: string) => {
      const state = getStateFromPath(externalLinkPath(path), navigationLinking.config);
      return state ? findFocusedRoute(state) : undefined;
    };
    expect(external(`forum/${UUID}?asPrivilegedUser=moderator&initialReadCount=2`)?.params).toEqual({
      forumID: UUID,
      initialReadCount: 2,
    });
    expect(external('forumpost/mentions?asPrivilegedUser=admin')?.params).toBeUndefined();
    expect(external(`lfg/${UUID}/update?intent=moderate`)?.params).toEqual({fezID: UUID});
    expect(external(`seamail/${UUID}?asPrivilegedUser=moderator`)?.params).toEqual({fezID: UUID});
  });

  it('keeps them for a path the app builds itself', () => {
    expect(resolveInAppLink(`forum/${UUID}?asPrivilegedUser=moderator`)?.params).toEqual({
      forumID: UUID,
      asPrivilegedUser: 'moderator',
    });
    expect(resolveInAppLink(`lfg/${UUID}/update?intent=moderate`)?.params).toEqual({fezID: UUID, intent: 'moderate'});
  });

  it('also drops the account marker', () => {
    expect(externalLinkPath(`seamail/${UUID}?account=abc&asPrivilegedUser=moderator`)).toBe(`seamail/${UUID}`);
  });
});
