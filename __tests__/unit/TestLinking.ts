import {readFileSync} from 'fs';
import {join} from 'path';

import {getPathFromState, getStateFromPath} from '@react-navigation/core';

import {navigationLinking} from '#src/Libraries/Linking';
import {universalLinkHosts} from '#src/Libraries/UrlParser';

const uuid = 'B13F1F2C-6CAC-4A33-A0AC-A19873EF5A12';

/**
 * Route path a state serializes back to. Regex params must not leak into generated paths.
 */
const pathForUrl = (path: string): string =>
  getPathFromState(getStateFromPath(path, navigationLinking.config)!, navigationLinking.config);

/**
 * Name of the deepest focused route that a path resolves to, as React Navigation would on an
 * incoming Universal Link or App Link.
 */
const screenForPath = (path: string): string | undefined => {
  let state = getStateFromPath(path, navigationLinking.config) as
    {routes: {name: string; state?: unknown}[]; index?: number} | undefined;
  let name: string | undefined;
  while (state) {
    const route = state.routes[state.index ?? state.routes.length - 1];
    name = route.name;
    state = route.state as typeof state;
  }
  return name;
};

describe('incoming link routes', () => {
  // Every path claimed in the issue and the server's apple-app-site-association.
  it.each([
    ['/about', 'AboutTwitarrScreen'],
    ['/faq', 'FaqScreen'],
    ['/codeOfConduct', 'MainConductScreen'],
    ['/map', 'MapScreen'],
    ['/time', 'MainTimeZoneScreen'],
    ['/hunts', 'HuntListScreen'],
    ['/directory', 'UserDirectoryScreen'],
    ['/users', 'UserDirectoryScreen'],
    ['/favorites', 'UserFavoritesScreen'],
    ['/forums', 'ForumCategoriesScreen'],
    [`/forums/${uuid}`, 'ForumCategoryScreen'],
    ['/seamail', 'SeamailListScreen'],
    [`/seamail/${uuid}`, 'SeamailChatScreen'],
    ['/lfg', 'LfgListScreen'],
    ['/lfg/joined', 'LfgListScreen'],
    ['/lfg/faq', 'LfgHelpScreen'],
    [`/lfg/${uuid}`, 'LfgScreen'],
    [`/lfg/${uuid}/chat`, 'LfgChatScreen'],
    ['/events', 'ScheduleDayScreen'],
    [`/events/${uuid}`, 'EventScreen'],
    ['/events/photographerreport', 'ShutternautReportScreen'],
    ['/dayplanner', 'ScheduleDayPlannerScreen'],
    ['/dayplanner/shutternauts', 'ShutternautCalendarScreen'],
    ['/dayplanner/subscribe', 'ScheduleDayPlannerSubscribeScreen'],
    ['/shutternauts', 'ShutternautHomeScreen'],
    ['/userrole/shutternaut/manage', 'ShutternautManageScreen'],
    ['/admin/regcodes', 'RegCodeManageScreen'],
    [`/admin/regcodes/showuser/${uuid}`, 'UserRegCodeScreen'],
    ['/admin/hunts', 'HuntManageScreen'],
    [`/events/personal/${uuid}`, 'SiteUILinkScreen'],
    ['/boardgames', 'BoardgameListScreen'],
    [`/boardgames/${uuid}`, 'BoardgameScreen'],
    ['/karaoke', 'KaraokePerformanceListScreen'],
    ['/performers', 'PerformerListScreen'],
    ['/photostream', 'PhotostreamScreen'],
    ['/photostream/report', 'SiteUILinkScreen'],
    ['/profile', 'UserSelfProfileScreen'],
    ['/eventfeedback', 'EventFeedbackSelectScreen'],
    [`/forum/${uuid}`, 'ForumThreadScreen'],
    ['/forum/containingpost/123', 'ForumThreadPostScreen'],
    [`/forumpost/${uuid}`, 'SiteUILinkScreen'],
    [`/performer/${uuid}`, 'PerformerScreen'],
    ['/performer/shadow/self', 'PerformerSelfScreen'],
    [`/user/${uuid}`, 'UserProfileScreen'],
    ['/username/grant', 'UsernameProfileScreen'],
    [`/privateevent/${uuid}`, 'PersonalEventScreen'],
    [`/hunt/${uuid}`, 'HuntScreen'],
    [`/puzzle/${uuid}`, 'HuntPuzzleScreen'],
    ['/quartermaster', 'QuartermasterListScreen'],
    ['/quartermaster/need', 'QuartermasterListScreen'],
    ['/quartermaster/owned', 'QuartermasterListScreen'],
    ['/quartermaster/about', 'QuartermasterListScreen'],
    [`/quartermaster/${uuid}`, 'QuartermasterItemScreen'],
    ['/quartermaster/create', 'QuartermasterCreateScreen'],
    ['/clients?platform=ios', 'SiteUILinkScreen'],
    ['/lfg/owned', 'LfgListScreen'],
    ['/lfg/create', 'LfgCreateScreen'],
    ['/forgotUsername', 'UsernameLookupScreen'],
    ['/resetPassword', 'ChangePasswordScreen'],
    ['/conductAgree', 'RegisterConductScreen'],
    ['/createAccount', 'RegisterScreen'],
    ['/profile/edit', 'EditUserProfileScreen'],
    [`/profile/edit/${uuid}`, 'EditUserProfileScreen'],
    ['/profile/username/edit', 'ChangeUsernameScreen'],
    [`/profile/username/edit/${uuid}`, 'ModerateChangeUsernameScreen'],
    [`/boardgames/${uuid}/createfez`, 'BoardgameCreateLfgScreen'],
    ['/blocks', 'UsersListScreen'],
    ['/moderator/seamail', 'SeamailListScreen'],
    ['/communitysupport/seamail', 'SeamailListScreen'],
    [`/forum/${uuid}/edit`, 'ForumThreadEditScreen'],
    ['/forumpost/edit/123', 'ForumPostEditScreen'],
    [`/quartermaster/${uuid}/edit`, 'QuartermasterEditScreen'],
    [`/forum/report/${uuid}`, 'ReportScreen'],
    [`/forumpost/report/123`, 'ReportScreen'],
    [`/lfg/report/${uuid}`, 'ReportScreen'],
    [`/lfg/post/report/${uuid}`, 'ReportScreen'],
    [`/photostream/report/${uuid}`, 'ReportScreen'],
    [`/quartermaster/report/${uuid}`, 'ReportScreen'],
    [`/profile/report/${uuid}`, 'ReportScreen'],
    ['/boardgames/guide', 'BoardgameRecommendScreen'],
    [`/boardgames/${uuid}/expansions`, 'BoardgameExpansionsScreen'],
    ['/notifications', 'NotificationLogScreen'],
    [`/lfg/${uuid}/update`, 'LfgEditScreen'],
    [`/lfg/${uuid}/edit`, 'LfgEditScreen'],
    [`/privateevent/${uuid}/update`, 'PersonalEventEditScreen'],
    ['/privateevent/create', 'PersonalEventCreateScreen'],
    ['/alertwords', 'AlertKeywordsScreen'],
    ['/mutewords', 'MuteKeywordsScreen'],
    ['/seamail/search', 'SeamailSearchScreen'],
    [`/seamail/${uuid}/edit`, 'SeamailEditScreen'],
    [`/forums/${uuid}/createForum`, 'ForumThreadCreateScreen'],
    ['/forum/search', 'ForumThreadSearchScreen'],
    ['/forum/favorites', 'ForumFavoritesScreen'],
    ['/forum/mutes', 'ForumMutesScreen'],
    ['/forum/owned', 'ForumOwnedScreen'],
    ['/forum/recent', 'ForumRecentScreen'],
    ['/forumpost/search', 'ForumPostSearchScreen'],
    ['/forumpost/favorite', 'ForumPostFavoriteScreen'],
    ['/forumpost/owned', 'ForumPostSelfScreen'],
    [`/lfg/${uuid}/members`, 'LfgParticipationScreen'],
    ['/seamail/create', 'SeamailCreateScreen'],
    ['/profile/sam', 'UsernameProfileScreen'],
    [`/karaoke/logperformance/${uuid}`, 'KaraokeLogPerformanceScreen'],
    ['/admin/dailythemes', 'DailyThemesScreen'],
    ['/eventfeedback/form/ABC123', 'EventFeedbackFormScreen'],
    ['/eventfeedback/form/submitted', 'SiteUILinkScreen'],
    ['/lfg?x=1', 'LfgListScreen'],
    ['/settings/pushnotifications?notificationType=seamailUnreadMsg', 'PushNotificationSettingsScreen'],
  ])('%s opens %s', (path, screen) => {
    expect(screenForPath(path)).toBe(screen);
  });

  it('decodes query params into route params', () => {
    const state = JSON.stringify(getStateFromPath('/clients?platform=a%20b', navigationLinking.config));
    expect(state).toContain('"platform":"a b"');
  });

  it('passes a known LFG endpoint through as a param', () => {
    const state = JSON.stringify(getStateFromPath('/lfg/joined', navigationLinking.config));
    expect(state).toContain('"endpoint":"joined"');
  });

  it.each([
    ['/forum/report/', 'forum'],
    ['/forumpost/report/', 'forum/post'],
    ['/lfg/report/', 'fez'],
    ['/lfg/post/report/', 'fez/post'],
    ['/photostream/report/', 'photostream'],
    ['/quartermaster/report/', 'quartermaster'],
    ['/profile/report/', 'users'],
  ])('%s opens the report screen for %s content', (prefix, contentType) => {
    const state = JSON.stringify(getStateFromPath(`${prefix}${uuid}`, navigationLinking.config));
    expect(state).toContain(`"contentType":"${contentType}"`);
    expect(state).toContain(`"contentID":"${uuid}"`);
  });

  it.each([
    ['/blocks', '"mode":"block"'],
    ['/moderator/seamail', '"asPrivilegedUser":"moderator"'],
    ['/communitysupport/seamail', '"asPrivilegedUser":"CommunitySupport"'],
    [`/profile/edit/${uuid}`, `"userID":"${uuid}"`],
  ])('%s carries its constant as a route param', (path, expected) => {
    const state = JSON.stringify(getStateFromPath(path, navigationLinking.config));
    expect(state).toContain(expected);
  });

  it('opens the favorites list without a mode', () => {
    const state = JSON.stringify(getStateFromPath('/favorites', navigationLinking.config));
    expect(state).not.toContain('"mode"');
  });

  it.each([
    ['unread', 'ForumUnreadScreen'],
    ['favorites', 'ForumFavoritesScreen'],
    ['owned', 'ForumOwnedScreen'],
    ['mutes', 'ForumMutesScreen'],
    ['recent', 'ForumRecentScreen'],
  ])('/forum/%s opens %s, limited to the category in ?cat=', (webPath, screen) => {
    expect(screenForPath(`/forum/${webPath}?cat=${uuid}`)).toBe(screen);
    expect(JSON.stringify(getStateFromPath(`/forum/${webPath}?cat=${uuid}`, navigationLinking.config))).toContain(
      `"cat":"${uuid}"`,
    );
    expect(screenForPath(`/forum/${webPath}`)).toBe(screen);
  });

  it('maps the old /lfg/open link onto the all list', () => {
    const state = JSON.stringify(getStateFromPath('/lfg/open', navigationLinking.config));
    expect(state).toContain('"endpoint":"all"');
  });

  it('round-trips restricted params without the regex', () => {
    expect(pathForUrl(`/events/${uuid}`)).toBe(`/events/${uuid}`);
    expect(pathForUrl('/lfg/joined')).toBe('/lfg/joined');
  });

  it('passes the ID through a UUID-restricted param', () => {
    const state = JSON.stringify(getStateFromPath(`/events/${uuid}`, navigationLinking.config));
    expect(state).toContain(`"eventID":"${uuid}"`);
  });

  it('passes the item ID through to the Quartermaster item screen', () => {
    const state = JSON.stringify(getStateFromPath(`/quartermaster/${uuid}`, navigationLinking.config));
    expect(state).toContain(`"itemID":"${uuid}"`);
  });

  it('parses the Quartermaster mine query param as a boolean', () => {
    const state = JSON.stringify(getStateFromPath('/quartermaster?mine=true', navigationLinking.config));
    expect(state).toContain('"mine":true');
  });
});

describe('native link claims', () => {
  const read = (...parts: string[]) => readFileSync(join(__dirname, '..', '..', ...parts), 'utf8');
  const matches = (text: string, regex: RegExp) => [...text.matchAll(regex)].map(match => match[1]).sort();
  const sorted = (hosts: string[]) => [...hosts].sort();
  const applinks = (file: string) => matches(read('ios', 'Tricordarr', file), /applinks:([^<]+)</g);
  const webcredentials = (file: string) => matches(read('ios', 'Tricordarr', file), /webcredentials:([^<]+)</g);
  const assetStatements = (buildType: string) =>
    matches(
      read('android', 'app', 'src', buildType, 'res', 'values', 'asset_statements.xml'),
      /https:\/\/([^/]+)\/\.well-known\/assetlinks\.json/g,
    );
  const manifest = (buildType: string) => read('android', 'app', 'src', buildType, 'AndroidManifest.xml');
  const hosts = (buildType: string) => matches(manifest(buildType), /android:host="([^"]+)"/g);
  const paths = (buildType: string) => matches(manifest(buildType), /android:path\w*="([^"]+)"/g);

  it('claims the same hosts in release builds', () => {
    expect(applinks('Tricordarr.entitlements')).toEqual(sorted(universalLinkHosts));
    expect(hosts('release')).toEqual(sorted(universalLinkHosts));
  });

  it('claims the same hosts in debug builds', () => {
    expect(applinks('Tricordarr.Debug.entitlements')).toEqual(sorted(universalLinkHosts));
    expect(hosts('debug')).toEqual(sorted(universalLinkHosts));
  });

  it('claims every Android path, matching the server', () => {
    expect(paths('debug')).toEqual([]);
    expect(paths('release')).toEqual([]);
  });

  it('shares credentials with the hosts each build claims', () => {
    expect(webcredentials('Tricordarr.entitlements')).toEqual(sorted(universalLinkHosts));
    expect(webcredentials('Tricordarr.Debug.entitlements')).toEqual(sorted(universalLinkHosts));
    expect(assetStatements('release')).toEqual(sorted(universalLinkHosts));
    expect(assetStatements('debug')).toEqual(sorted(universalLinkHosts));
  });
});
