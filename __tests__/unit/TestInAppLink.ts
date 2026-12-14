import {resolveInAppLink} from '#src/Libraries/InAppLink';
import {CommonStackComponents} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {ForumStackComponents} from '#src/Navigation/Stacks/Forum/ForumStackComponents';
import {LfgStackComponents} from '#src/Navigation/Stacks/Lfg/LfgStackComponents';

const UUID = '0b7a5a52-1c2e-4b9a-9d6e-3f1f0c2a7b11';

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
});
