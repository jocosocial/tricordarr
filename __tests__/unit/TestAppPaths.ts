// OpenPath reads the logger, which pulls in native modules that Jest does not load.
jest.mock('#src/Libraries/Logger', () => ({
  createLogger: () => ({debug: jest.fn(), info: jest.fn(), warn: jest.fn(), error: jest.fn()}),
}));

import {StackActions} from '@react-navigation/native';

import {CheckpointPreview} from '#src/Enums/CheckpointPreview';
import {FezType} from '#src/Enums/FezType';
import {OobeLocation} from '#src/Enums/OobeLocation';
import {ReportContentType} from '#src/Enums/ReportContentType';
import {AppPaths, fillPath, withQuery} from '#src/Libraries/AppPaths';
import {resolveInAppLink} from '#src/Libraries/InAppLink';
import {executePathPlan, planPath} from '#src/Libraries/OpenPath';
import {CommonStackComponents} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {ForumStackComponents} from '#src/Navigation/Stacks/Forum/ForumStackComponents';
import {LfgStackComponents} from '#src/Navigation/Stacks/Lfg/LfgStackComponents';

const FORUM_ID = '0b7a5a52-1c2e-4b9a-9d6e-3f1f0c2a7b11';
const FEZ_ID = '7c2c3f64-5d8a-4f61-8f0e-0a5b9d2c1e33';
const CATEGORY_ID = '9e1d4c0a-3b7f-4a52-b8d6-6c2e7f1a9d40';

/** Params without the ones that did not decode or were not given, as `{a: undefined}` and `{}` are the same to a screen. */
const dropUndefined = (params?: object): object | undefined => {
  const entries = Object.entries(params ?? {}).filter(([, value]) => value !== undefined);
  return entries.length > 0 ? Object.fromEntries(entries) : undefined;
};

/** What a built path opens: the screen and its params, as the linking config reads them. */
const opens = (path: string) => {
  const resolved = resolveInAppLink(path);
  return resolved && {screen: resolved.screen, params: dropUndefined(resolved.params)};
};

describe('AppPaths round trip', () => {
  // A path built from params resolves back to the same screen and params, so the builders and the linking config
  // cannot drift apart.
  it.each([
    [
      'forumCategory',
      AppPaths.forumCategory(CATEGORY_ID),
      CommonStackComponents.forumCategoryScreen,
      {categoryID: CATEGORY_ID},
    ],
    ['forumThread', AppPaths.forumThread(FORUM_ID), CommonStackComponents.forumThreadScreen, {forumID: FORUM_ID}],
    [
      'forumThread with read state and elevation',
      AppPaths.forumThread(FORUM_ID, {initialReadCount: 4, initialPostCount: 9, asPrivilegedUser: 'moderator'}),
      CommonStackComponents.forumThreadScreen,
      {forumID: FORUM_ID, initialReadCount: 4, initialPostCount: 9, asPrivilegedUser: 'moderator'},
    ],
    [
      'forumThread with a title that needs encoding',
      AppPaths.forumThread(FORUM_ID, {titleOverride: 'Q&A: 100% "fun" #1 / more?'}),
      CommonStackComponents.forumThreadScreen,
      {forumID: FORUM_ID, titleOverride: 'Q&A: 100% "fun" #1 / more?'},
    ],
    [
      'forumThreadPost',
      AppPaths.forumThreadPost(123, {forumID: FORUM_ID, asPrivilegedUser: 'TwitarrTeam'}),
      CommonStackComponents.forumThreadPostScreen,
      {postID: '123', forumID: FORUM_ID, asPrivilegedUser: 'TwitarrTeam'},
    ],
    [
      'forumThreadCreate',
      AppPaths.forumThreadCreate(CATEGORY_ID),
      CommonStackComponents.forumThreadCreateScreen,
      {categoryId: CATEGORY_ID},
    ],
    [
      'forumThreadEdit as a moderator',
      AppPaths.forumThreadEdit(FORUM_ID, {intent: 'moderate'}),
      CommonStackComponents.forumThreadEditScreen,
      {forumID: FORUM_ID, intent: 'moderate'},
    ],
    ['forumPostEdit', AppPaths.forumPostEdit('42'), CommonStackComponents.forumPostEditScreen, {postID: '42'}],
    [
      'forumPostEdit as a moderator',
      AppPaths.forumPostEdit(42, {intent: 'moderate'}),
      CommonStackComponents.forumPostEditScreen,
      {postID: '42', intent: 'moderate'},
    ],
    ['forumThreadSearch', AppPaths.forumThreadSearch(), CommonStackComponents.forumThreadSearchScreen, undefined],
    [
      'forumThreadSearch in a category',
      AppPaths.forumThreadSearch({categoryID: CATEGORY_ID}),
      CommonStackComponents.forumThreadSearchScreen,
      {categoryID: CATEGORY_ID},
    ],
    [
      'forumPostSearch in a thread',
      AppPaths.forumPostSearch({forumID: FORUM_ID}),
      CommonStackComponents.forumPostSearchScreen,
      {forumID: FORUM_ID},
    ],
    ['forumPostMentions', AppPaths.forumPostMentions(), CommonStackComponents.forumPostMentionScreen, undefined],
    [
      'forumPostMentions as a privileged account',
      AppPaths.forumPostMentions({asPrivilegedUser: 'CommunitySupport'}),
      CommonStackComponents.forumPostMentionScreen,
      {asPrivilegedUser: 'CommunitySupport'},
    ],
    ['forumCategories', AppPaths.forumCategories(), ForumStackComponents.forumCategoriesScreen, undefined],
    ['forumFavorites', AppPaths.forumFavorites(), ForumStackComponents.forumFavoritesScreen, undefined],
    [
      'forumRecent in a category',
      AppPaths.forumRecent({cat: CATEGORY_ID}),
      ForumStackComponents.forumRecentScreen,
      {cat: CATEGORY_ID},
    ],
    ['forumMutes', AppPaths.forumMutes(), ForumStackComponents.forumMutesScreen, undefined],
    ['forumOwned', AppPaths.forumOwned(), ForumStackComponents.forumOwnedScreen, undefined],
    ['forumPostFavorites', AppPaths.forumPostFavorites(), ForumStackComponents.forumPostFavoriteScreen, undefined],
    ['forumPostSelf', AppPaths.forumPostSelf(), ForumStackComponents.forumPostSelfScreen, undefined],
    ['lfg', AppPaths.lfg(FEZ_ID), CommonStackComponents.lfgScreen, {fezID: FEZ_ID}],
    [
      'lfgChat',
      AppPaths.lfgChat(FEZ_ID, {initialReadCount: 0}),
      CommonStackComponents.lfgChatScreen,
      {fezID: FEZ_ID, initialReadCount: 0},
    ],
    ['lfgChat without a read count', AppPaths.lfgChat(FEZ_ID), CommonStackComponents.lfgChatScreen, {fezID: FEZ_ID}],
    [
      'lfgEdit as a moderator',
      AppPaths.lfgEdit(FEZ_ID, {intent: 'moderate'}),
      CommonStackComponents.lfgEditScreen,
      {fezID: FEZ_ID, intent: 'moderate'},
    ],
    [
      'lfgParticipation',
      AppPaths.lfgParticipation(FEZ_ID),
      CommonStackComponents.lfgParticipationScreen,
      {fezID: FEZ_ID},
    ],
    ['lfgHelp', AppPaths.lfgHelp(), CommonStackComponents.lfgHelpScreen, undefined],
    [
      'lfgCreate with a prefilled form',
      AppPaths.lfgCreate({
        title: 'Cards & more',
        info: 'Created from Forum thread (tricordarr://forum/abc?x=1&y=2)',
        fezType: FezType.meetup,
        maxCapacity: 0,
        cruiseDay: 3,
        initialUserIDs: `${FORUM_ID},${FEZ_ID}`,
      }),
      CommonStackComponents.lfgCreateScreen,
      {
        title: 'Cards & more',
        info: 'Created from Forum thread (tricordarr://forum/abc?x=1&y=2)',
        fezType: FezType.meetup,
        maxCapacity: 0,
        cruiseDay: 3,
        initialUserIDs: `${FORUM_ID},${FEZ_ID}`,
      },
    ],
    ['lfgCreate', AppPaths.lfgCreate(), CommonStackComponents.lfgCreateScreen, undefined],
    [
      'privateEventChat',
      AppPaths.privateEventChat(FEZ_ID, {initialReadCount: 2}),
      CommonStackComponents.privateEventChatScreen,
      {fezID: FEZ_ID, initialReadCount: 2},
    ],
    [
      'seamailChat',
      AppPaths.seamailChat(FEZ_ID, {initialReadCount: 2, asPrivilegedUser: 'moderator'}),
      CommonStackComponents.seamailChatScreen,
      {fezID: FEZ_ID, initialReadCount: 2, asPrivilegedUser: 'moderator'},
    ],
    ['personalEvent', AppPaths.personalEvent(FEZ_ID), CommonStackComponents.personalEventScreen, {eventID: FEZ_ID}],
  ])('%s', (_name, path, screen, params) => {
    expect(opens(path)).toEqual({screen, params});
  });

  it('opens each LFG list endpoint as the list screen', () => {
    expect(opens(AppPaths.lfgList())).toEqual({screen: LfgStackComponents.lfgListScreen, params: undefined});
    expect(opens(AppPaths.lfgList('joined'))).toEqual({
      screen: LfgStackComponents.lfgListScreen,
      params: {endpoint: 'joined'},
    });
    expect(opens(AppPaths.lfgList('owner'))).toEqual({
      screen: LfgStackComponents.lfgListScreen,
      params: {endpoint: 'owner'},
    });
    expect(opens(AppPaths.lfgList('former'))).toEqual({
      screen: LfgStackComponents.lfgListScreen,
      params: {endpoint: 'former'},
    });
    expect(opens(AppPaths.lfgList('joined', {onlyNew: true, cruiseDay: 2}))).toEqual({
      screen: LfgStackComponents.lfgListScreen,
      params: {endpoint: 'joined', onlyNew: true, cruiseDay: 2},
    });
  });

  it('writes the web UI paths', () => {
    expect(AppPaths.forumThread(FORUM_ID)).toBe(`/forum/${FORUM_ID}`);
    expect(AppPaths.lfgList()).toBe('/lfg');
    expect(AppPaths.lfgList('owner')).toBe('/lfg/owned');
    expect(AppPaths.lfgChat(FEZ_ID)).toBe(`/lfg/${FEZ_ID}/chat`);
    expect(AppPaths.forumThreadPost(7)).toBe('/forum/containingpost/7');
  });

  it('leaves a param off when the screen value is not a valid one', () => {
    // A value that cannot be read as its type is dropped, so the screen opens as if it were absent.
    expect(opens(`/forum/${FORUM_ID}?initialReadCount=abc&asPrivilegedUser=root`)).toEqual({
      screen: CommonStackComponents.forumThreadScreen,
      params: {forumID: FORUM_ID},
    });
  });
});

describe('fillPath and withQuery', () => {
  it('encodes values and drops an optional segment', () => {
    expect(fillPath(CommonStackComponents.usernameProfileScreen, {username: 'a b/c'})).toBe('/username/a%20b%2Fc');
    expect(fillPath(CommonStackComponents.mapScreen)).toBe('/map');
    expect(fillPath(CommonStackComponents.mapScreen, {deckNumber: 3})).toBe('/map/3');
  });

  it('throws for a missing required param', () => {
    expect(() => fillPath(CommonStackComponents.forumThreadScreen)).toThrow('forumID');
  });

  it('writes booleans, numbers and repeated keys, and skips undefined', () => {
    expect(withQuery('/x', {a: true, b: 0, c: undefined, d: ['1', '2']})).toBe('/x?a=true&b=0&d=1&d=2');
    expect(withQuery('/x')).toBe('/x');
    expect(withQuery('/x', {a: undefined})).toBe('/x');
  });
});

describe('planPath', () => {
  const forumStack = ['ForumCategoriesScreen', 'ForumFavoritesScreen', 'ForumThreadScreen'];

  it('pushes a common screen onto any stack', () => {
    expect(planPath(AppPaths.forumThread(FORUM_ID, {initialReadCount: 3}), [])).toEqual({
      kind: 'stack',
      screen: CommonStackComponents.forumThreadScreen,
      params: {forumID: FORUM_ID, initialReadCount: 3},
      pathParams: ['forumID'],
    });
  });

  it('goes to the screen in its own tab when asked, whatever the current stack holds', () => {
    expect(planPath(AppPaths.scheduleDay({noDrawer: true}), ['MainScreen', 'ScheduleDayScreen'])).toMatchObject({
      kind: 'stack',
    });
    expect(
      planPath(AppPaths.scheduleDay({noDrawer: true}), ['MainScreen', 'ScheduleDayScreen'], {inTab: true}),
    ).toEqual({
      kind: 'link',
    });
    expect(planPath(AppPaths.home(), ['MainScreen'], {inTab: true})).toEqual({kind: 'link'});
  });

  it('pushes a stack-only screen only where the stack has it', () => {
    expect(planPath(AppPaths.forumFavorites(), forumStack)).toMatchObject({
      kind: 'stack',
      screen: ForumStackComponents.forumFavoritesScreen,
    });
    // From another tab it navigates as a link does, into the Forums tab.
    expect(planPath(AppPaths.forumFavorites(), ['MainScreen'])).toEqual({kind: 'link'});
    expect(planPath(AppPaths.forumFavorites())).toEqual({kind: 'link'});
  });

  it('pushes the LFG list with a filter within the LFG stack, but focuses the tab for the bare list', () => {
    const lfgStack = ['LfgListScreen', 'LfgScreen'];
    expect(planPath(AppPaths.lfgList('former'), lfgStack)).toMatchObject({
      kind: 'stack',
      screen: LfgStackComponents.lfgListScreen,
      params: {endpoint: 'former'},
    });
    expect(planPath(AppPaths.lfgList(), lfgStack)).toEqual({kind: 'tab', tab: 'LfgTab'});
    expect(planPath(AppPaths.forumCategories(), forumStack)).toEqual({kind: 'tab', tab: 'ForumsTab'});
  });

  it('opens a drawer destination root through its tab, never a push', () => {
    expect(planPath('/photostream', ['PhotostreamScreen'])).toEqual({kind: 'destination', key: 'photostream'});
    expect(planPath('/directory', forumStack)).toEqual({kind: 'destination', key: 'directory'});
    expect(planPath('/help', forumStack)).toEqual({kind: 'destination', key: 'help'});
  });

  it('keeps Deck Map a screen content pushes', () => {
    expect(planPath('/map/3', forumStack)).toMatchObject({kind: 'stack', screen: CommonStackComponents.mapScreen});
  });

  it('reports a path that matches no route', () => {
    expect(planPath('', forumStack).kind).not.toBe('stack');
  });
});

describe('executePathPlan', () => {
  const makeNavigator = (routes: {name: string; params?: object}[]) => {
    const dispatch = jest.fn();
    const navigator = {
      dispatch,
      getState: () => ({index: routes.length - 1, routeNames: ['LfgScreen', 'LfgChatScreen'], routes}),
    };
    return {navigator, dispatch};
  };
  const openDestination = jest.fn(() => true);
  const run = (path: string, mode: 'push' | 'replace' | 'popToOrPush', routes: {name: string; params?: object}[]) => {
    const {navigator, dispatch} = makeNavigator(routes);
    const result = executePathPlan(
      planPath(path, navigator.getState().routeNames),
      path,
      {mode},
      {navigator, openDestination},
    );
    return {result, dispatch};
  };

  it('pushes by default and replaces on request', () => {
    const path = AppPaths.lfg(FEZ_ID);
    expect(run(path, 'push', [{name: 'LfgListScreen'}]).dispatch).toHaveBeenCalledWith(
      StackActions.push('LfgScreen', {fezID: FEZ_ID}),
    );
    expect(run(path, 'replace', [{name: 'LfgListScreen'}]).dispatch).toHaveBeenCalledWith(
      StackActions.replace('LfgScreen', {fezID: FEZ_ID}),
    );
  });

  it('pops back to the same screen instead of stacking a copy', () => {
    // LFG -> chat -> back to the LFG: pop one, not push.
    const {dispatch} = run(AppPaths.lfg(FEZ_ID), 'popToOrPush', [
      {name: 'LfgScreen', params: {fezID: FEZ_ID}},
      {name: 'LfgChatScreen', params: {fezID: FEZ_ID}},
    ]);
    expect(dispatch).toHaveBeenCalledWith(StackActions.pop(1));
  });

  it('pushes when the screen below is a different LFG', () => {
    const {dispatch} = run(AppPaths.lfg(FEZ_ID), 'popToOrPush', [
      {name: 'LfgScreen', params: {fezID: FORUM_ID}},
      {name: 'LfgChatScreen', params: {fezID: FORUM_ID}},
    ]);
    expect(dispatch).toHaveBeenCalledWith(StackActions.push('LfgScreen', {fezID: FEZ_ID}));
  });

  it('hands a destination root to the destination opener and does not push', () => {
    const {result, dispatch} = run('/photostream', 'push', [{name: 'LfgScreen'}]);
    expect(result).toBe(true);
    expect(openDestination).toHaveBeenCalledWith('photostream');
    expect(dispatch).not.toHaveBeenCalled();
  });

  it('does nothing for a path that matches no route', () => {
    const {result, dispatch} = run('', 'push', [{name: 'LfgScreen'}]);
    expect(result).toBe(false);
    expect(dispatch).not.toHaveBeenCalled();
  });
});

describe('AppPaths builders for the screens that were opened by name', () => {
  // Each builder resolves back to its screen and the params a call site used to pass, with the types the screen reads
  // (numbers, booleans and enums are decoded from the query).
  it.each([
    ['userProfile', AppPaths.userProfile(FEZ_ID), 'UserProfileScreen', {userID: FEZ_ID}],
    [
      'login from the setup flow',
      AppPaths.login({mode: 'boarding', serverUrl: 'https://twitarr.com', username: 'sam'}),
      'LoginScreen',
      {mode: 'boarding', serverUrl: 'https://twitarr.com', username: 'sam'},
    ],
    [
      'registerConduct to view only',
      AppPaths.registerConduct({mode: 'boarding', serverUrl: 'https://twitarr.com', viewOnly: true}),
      'RegisterConductScreen',
      {mode: 'boarding', serverUrl: 'https://twitarr.com', viewOnly: true},
    ],
    [
      'register',
      AppPaths.register({serverUrl: 'https://twitarr.com'}),
      'RegisterScreen',
      {serverUrl: 'https://twitarr.com'},
    ],
    ['cruiseSettings', AppPaths.cruiseSettings(), 'CruiseSettingsScreen', undefined],
    ['timeSettings', AppPaths.timeSettings(), 'TimeSettingsScreen', undefined],
    ['notificationLog', AppPaths.notificationLog(), 'NotificationLogScreen', undefined],
    [
      'report of a post in a chat',
      AppPaths.report(ReportContentType.fezPost, 12),
      'ReportScreen',
      {contentType: ReportContentType.fezPost, contentID: '12'},
    ],
    [
      'report of a forum',
      AppPaths.report(ReportContentType.forum, FORUM_ID),
      'ReportScreen',
      {contentType: ReportContentType.forum, contentID: FORUM_ID},
    ],
    ['usersList of mutes', AppPaths.usersList('mute'), 'UsersListScreen', {mode: 'mute'}],
    ['usersList of blocks', AppPaths.usersList('block'), 'UsersListScreen', {mode: 'block'}],
    [
      'siteUI at a page with a query in its ID',
      AppPaths.siteUI({timestamp: 't1', resource: 'performer', id: 'add?performer=a/b', admin: true}),
      'SiteUIScreen',
      {timestamp: 't1', resource: 'performer', id: 'add?performer=a/b', admin: true},
    ],
    [
      'siteUI at a resource with a slash',
      AppPaths.siteUI({timestamp: 't1', resource: 'performer/add', admin: true}),
      'SiteUIScreen',
      {timestamp: 't1', resource: 'performer/add', admin: true},
    ],
    [
      'seamailList as a privileged account',
      AppPaths.seamailList({onlyNew: true, asPrivilegedUser: 'CommunitySupport', noDrawer: true}),
      'SeamailListScreen',
      {onlyNew: true, asPrivilegedUser: 'CommunitySupport', noDrawer: true},
    ],
    ['scheduleDay without a drawer', AppPaths.scheduleDay({noDrawer: true}), 'ScheduleDayScreen', {noDrawer: true}],
    ['microKaraokeSong', AppPaths.microKaraokeSong(7), 'MicroKaraokeSongScreen', {songID: 7}],
    [
      'krakenTalkReceive',
      AppPaths.krakenTalkReceive('c1', 'u1', 'sam'),
      'KrakenTalkReceiveScreen',
      {callID: 'c1', callerUserID: 'u1', callerUsername: 'sam'},
    ],
    [
      'oobeServer',
      AppPaths.oobeServer({mode: 'firstRun', location: OobeLocation.ship, serverUrl: 'https://twitarr.com'}),
      'OobeServerScreen',
      {mode: 'firstRun', location: OobeLocation.ship, serverUrl: 'https://twitarr.com'},
    ],
    [
      'checkpointPreviewSetting',
      AppPaths.checkpointPreviewSetting(CheckpointPreview.preRegistration),
      'CheckpointPreviewSettingScreen',
      {preview: CheckpointPreview.preRegistration},
    ],
    ['sessionDetails', AppPaths.sessionDetails(FEZ_ID), 'SessionDetailsScreen', {sessionID: FEZ_ID}],
    ['eventHelp', AppPaths.eventHelp({mode: 'shadow'}), 'EventHelpScreen', {mode: 'shadow'}],
    ['eventFeedbackHelp', AppPaths.eventFeedbackHelp({mode: 'admin'}), 'EventFeedbackHelpScreen', {mode: 'admin'}],
    [
      'quartermasterEdit as a moderator',
      AppPaths.quartermasterEdit(FEZ_ID, {intent: 'moderate'}),
      'QuartermasterEditScreen',
      {itemID: FEZ_ID, intent: 'moderate'},
    ],
    [
      'seamailEdit as a moderator',
      AppPaths.seamailEdit(FEZ_ID, {intent: 'moderate'}),
      'SeamailEditScreen',
      {fezID: FEZ_ID, intent: 'moderate'},
    ],
    [
      'personalEventEdit as a moderator',
      AppPaths.personalEventEdit(FEZ_ID, {intent: 'moderate'}),
      'PersonalEventEditScreen',
      {fezID: FEZ_ID, intent: 'moderate'},
    ],
    ['editUserProfile', AppPaths.editUserProfile({userID: FEZ_ID}), 'EditUserProfileScreen', {userID: FEZ_ID}],
    [
      'performer from an event',
      AppPaths.performer(FEZ_ID, {eventID: FORUM_ID}),
      'PerformerScreen',
      {id: FEZ_ID, eventID: FORUM_ID},
    ],
    [
      'performerEdit from an event',
      AppPaths.performerEdit(FEZ_ID, {eventID: FORUM_ID}),
      'PerformerEditScreen',
      {performerID: FEZ_ID, eventID: FORUM_ID},
    ],
    ['map at a room', AppPaths.map({room: '7000A'}), 'MapScreen', {room: '7000A'}],
    ['map at a location', AppPaths.map({location: 'Lido & Pool'}), 'MapScreen', {location: 'Lido & Pool'}],
    [
      'personalEventCreate on a day',
      AppPaths.personalEventCreate({cruiseDay: 3, initialUserIDs: 'a,b'}),
      'PersonalEventCreateScreen',
      {cruiseDay: 3, initialUserIDs: 'a,b'},
    ],
    [
      'seamailCreate with a title and elevation',
      AppPaths.seamailCreate({initialTitle: 'Hi there', initialUserIDs: 'a', asPrivilegedUser: 'moderator'}),
      'SeamailCreateScreen',
      {initialTitle: 'Hi there', initialUserIDs: 'a', asPrivilegedUser: 'moderator'},
    ],
    ['scheduleDayPlanner', AppPaths.scheduleDayPlanner({cruiseDay: 2}), 'ScheduleDayPlannerScreen', {cruiseDay: 2}],
    ['scheduleRooms', AppPaths.scheduleRooms(), 'ScheduleRoomsScreen', undefined],
    ['scheduleOverlap', AppPaths.scheduleOverlap({fezID: FEZ_ID}), 'ScheduleOverlapScreen', {fezID: FEZ_ID}],
    ['seamailSearch', AppPaths.seamailSearch({forUser: 'moderator'}), 'SeamailSearchScreen', {forUser: 'moderator'}],
    [
      'performerSearch',
      AppPaths.performerSearch({performerType: 'shadow'}),
      'PerformerSearchScreen',
      {performerType: 'shadow'},
    ],
    [
      'quartermasterCreate',
      AppPaths.quartermasterCreate({category: undefined}),
      'QuartermasterCreateScreen',
      undefined,
    ],
    [
      'communitySupportReportStatus',
      AppPaths.communitySupportReportStatus(FEZ_ID, {status: undefined}),
      'CommunitySupportReportStatusScreen',
      {reportID: FEZ_ID},
    ],
    [
      'karaokeLogPerformance',
      AppPaths.karaokeLogPerformance('12', {artist: 'A & B', songName: 'Song?'}),
      'KaraokeLogPerformanceScreen',
      {songID: '12', artist: 'A & B', songName: 'Song?'},
    ],
    [
      'adminEventFeedbackReports',
      AppPaths.adminEventFeedbackReports({location: 'Lido', userID: FEZ_ID}),
      'AdminEventFeedbackReportsScreen',
      {location: 'Lido', userID: FEZ_ID},
    ],
    [
      'eventLocation on a day',
      AppPaths.eventLocation('Lido Deck', {cruiseDay: 4}),
      'EventLocationScreen',
      {location: 'Lido Deck', cruiseDay: 4},
    ],
    [
      'lfgAddParticipant',
      AppPaths.lfgAddParticipant(FEZ_ID, {fezType: FezType.open}),
      'LfgAddParticipantScreen',
      {fezID: FEZ_ID, fezType: FezType.open},
    ],
    ['adminAnnouncementEdit', AppPaths.adminAnnouncementEdit(12), 'AdminAnnouncementEditScreen', {announcementID: 12}],
    ['adminAnnouncementCreate', AppPaths.adminAnnouncementCreate(), 'AdminAnnouncementEditScreen', undefined],
    ['adminDailyThemeCreate', AppPaths.adminDailyThemeCreate(), 'AdminDailyThemeEditScreen', undefined],
    ['adminClientAppCreate', AppPaths.adminClientAppCreate(), 'AdminClientAppEditScreen', undefined],
    ['huntCreate', AppPaths.huntCreate(), 'HuntEditScreen', undefined],
  ])('%s', (_name, path, screen, params) => {
    expect(opens(path)).toEqual({screen, params});
  });
});
