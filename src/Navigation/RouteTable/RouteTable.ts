import {ReportContentType} from '#src/Enums/ReportContentType';
import {ElevationQuerySchema, ModerateIntentQuerySchema} from '#src/Navigation/RouteParams/CommonRouteParams';
import {
  ForumCategoryParamsSchema,
  ForumPostAlertwordParamsSchema,
  ForumPostEditParamsSchema,
  ForumPostHashtagParamsSchema,
  ForumPostMentionParamsSchema,
  ForumPostPinnedParamsSchema,
  ForumPostSearchParamsSchema,
  ForumPostSelfParamsSchema,
  ForumRelationParamsSchema,
  ForumThreadCreateParamsSchema,
  ForumThreadEditParamsSchema,
  ForumThreadParamsSchema,
  ForumThreadPostParamsSchema,
  ForumThreadPostQuerySchema,
  ForumThreadQuerySchema,
  ForumThreadSearchParamsSchema,
  ForumUserParamsSchema,
} from '#src/Navigation/RouteParams/ForumRouteParams';
import {
  ChatQuerySchema,
  FezChatParamsSchema,
  FezIDParamsSchema,
  LfgAddParticipantParamsSchema,
  LfgAddParticipantQuerySchema,
  LfgCreateParamsSchema,
  LfgCreateQuerySchema,
  LfgEditParamsSchema,
  LfgListParamsSchema,
  LfgListQuerySchema,
  LfgSearchParamsSchema,
  SeamailChatQuerySchema,
} from '#src/Navigation/RouteParams/LfgRouteParams';
import {
  child,
  destination,
  root,
  type RouteSpec,
  settingsPage,
  shared,
  tabOnly,
  tabRoot,
  unlinked,
} from '#src/Navigation/RouteTable/RouteSpec';
import type {ChatStackParamList} from '#src/Navigation/Stacks/Chat/ChatStackComponents';
import type {CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import type {ForumStackParamList} from '#src/Navigation/Stacks/Forum/ForumStackComponents';
import type {LfgStackParamList} from '#src/Navigation/Stacks/Lfg/LfgStackComponents';
import type {MainStackParamList} from '#src/Navigation/Stacks/Main/MainStackComponents';
import type {OobeStackParamList} from '#src/Navigation/Stacks/Oobe/OobeStackComponents';
import type {RootStackParamList} from '#src/Navigation/Stacks/Root/RootStackComponents';
import type {ScheduleStackParamList} from '#src/Navigation/Stacks/Schedule/ScheduleStackComponents';
import type {SettingsStackParamList} from '#src/Navigation/Stacks/Settings/SettingsStackComponents';
import {QuartermasterListQuerySchema} from '#src/Structs/QueryStructs';

/**
 * The LFG list's endpoints as the web UI writes them in a path. The default list has no segment, `open` is the old name
 * for it, and the user's own LFGs are `owned`.
 */
const LFG_ENDPOINT_PATTERN = 'all|open|joined|owned|former';

/** The endpoint a path segment names. Without one, or with `open`, it is the default list, `all`. */
const parseLfgEndpoint = (value?: string): string => {
  if (!value || value === 'open') {
    return 'all';
  }
  return value === 'owned' ? 'owner' : value;
};

/** The path segment of an endpoint: `all` has none, and the app's `owner` is the web UI's `owned`. */
const stringifyLfgEndpoint = (value: string): string => {
  if (value === 'owner') {
    return 'owned';
  }
  return (value === 'all' ? undefined : value) as string;
};

/**
 * The web UI's report pages, `/forum/report/:id` and the like, all open ReportScreen. The first path segment is the
 * kind of content, which `parse` turns into the screen's `contentType`.
 */
const REPORT_CONTENT_TYPE_BY_PATH: Record<string, ReportContentType> = {
  forum: ReportContentType.forum,
  forumpost: ReportContentType.forumPost,
  lfg: ReportContentType.fez,
  'lfg/post': ReportContentType.fezPost,
  photostream: ReportContentType.photostreamImage,
  quartermaster: ReportContentType.quartermasterItem,
  profile: ReportContentType.users,
};
const REPORT_LINK_PATH = `:contentType(${Object.keys(REPORT_CONTENT_TYPE_BY_PATH).join('|')})/report/:contentID`;
const stringifyReportContentType = (value: ReportContentType): string =>
  Object.keys(REPORT_CONTENT_TYPE_BY_PATH).find(key => REPORT_CONTENT_TYPE_BY_PATH[key] === value) as string;

/**
 * Every route name of the app: the screens of each stack's param list, the root container's routes among them. The
 * table below has exactly these keys, so adding a screen to a param list without an entry, or an entry without a
 * screen, does not compile.
 */
export type ScreenName = keyof (RootStackParamList &
  OobeStackParamList &
  CommonStackParamList &
  MainStackParamList &
  ChatStackParamList &
  ForumStackParamList &
  LfgStackParamList &
  ScheduleStackParamList &
  SettingsStackParamList);

/**
 * The route table: one entry per screen, written once. Order matters where two paths could match one URL, since the
 * linking config reads entries in this order. `docs/Navigation.md`, "The route table", explains each field and what
 * is derived from it.
 */
export const ROUTES = {
  OobeWelcomeScreen: root({path: 'oobe', navigator: 'OobeStackNavigator'}),
  LighterScreen: root({path: 'lighter'}),
  MainScreen: tabRoot('HomeTab', {path: 'home'}),
  HelpIndexScreen: destination('help', {path: 'help'}),
  AdminScreen: destination('admin', {path: 'admin'}),
  RegCodeManageScreen: destination('regCodes', {path: 'admin/regcodes'}),
  UserRegCodeScreen: child('regCodes', {path: 'admin/regcodes/showuser/:userID', uuid: true}),
  HuntManageScreen: destination('huntManage', {path: 'admin/hunts'}),
  ShutternautHomeScreen: destination('shutternauts', {path: 'shutternauts'}),
  ShutternautManageScreen: child('shutternauts', {path: 'userrole/shutternaut/manage'}),
  AboutTricordarrScreen: shared('HomeTab', {path: 'about-app', push: false}),
  AboutTwitarrScreen: shared('HomeTab', {path: 'about', push: false}),
  PrivacyScreen: shared('HomeTab', {path: 'privacy'}),
  FaqScreen: destination('faq', {stack: 'main', path: 'faq'}),
  SiteUIScreen: shared('HomeTab', {path: 'twitarrtab/:timestamp?/:resource?/:id?/:action?', push: false}),
  UserDirectoryScreen: destination('directory', {
    stack: 'main',
    path: 'users',
    // The web UI calls this page /directory.
    aliases: ['directory'],
  }),
  MainConductScreen: destination('codeOfConduct', {stack: 'main', path: 'codeOfConduct'}),
  DailyThemesScreen: destination('dailyThemes', {
    path: 'dailyThemes',
    // The web UI keeps the daily themes under the admin pages.
    aliases: ['admin/dailythemes'],
  }),
  PhotostreamScreen: destination('photostream', {stack: 'main', path: 'photostream'}),
  MicroKaraokeListScreen: destination('microkaraoke', {stack: 'main', path: 'microkaraoke'}),
  KaraokePerformanceListScreen: destination('karaoke', {stack: 'main', path: 'karaoke'}),
  KaraokeSearchScreen: child('karaoke', {stack: 'main', path: 'karaoke/search'}),
  KaraokeFavoritesListScreen: child('karaoke', {stack: 'main', path: 'karaoke/favorites'}),
  KaraokeLogPerformanceScreen: child('karaoke', {stack: 'main', path: 'karaoke/logperformance/:songID'}),
  PerformerListScreen: destination('performers', {stack: 'main', path: 'performers'}),
  PerformerSelfScreen: destination('performerSelf', {path: 'performer/shadow/self'}),
  PerformerScreen: child('performers', {path: 'performer/:id', uuid: true}),
  QuartermasterListScreen: destination('quartermaster', {
    stack: 'main',
    path: 'quartermaster',
    // The website's Need / Owned / About pages open the board; category and mine come from the query.
    aliases: ['quartermaster/need', 'quartermaster/owned', 'quartermaster/about'],
    query: {schema: QuartermasterListQuerySchema, keys: ['category', 'mine']},
  }),
  QuartermasterCreateScreen: child('quartermaster', {path: 'quartermaster/create'}),
  QuartermasterEditScreen: child('quartermaster', {path: 'quartermaster/:itemID/edit', uuid: true}),
  QuartermasterItemScreen: child('quartermaster', {path: 'quartermaster/:itemID', uuid: true}),
  AlertKeywordsScreen: shared('HomeTab', {path: 'alertwords'}),
  MuteKeywordsScreen: shared('HomeTab', {path: 'mutewords'}),
  MainTimeZoneScreen: destination('time', {path: 'time'}),
  BoardgameListScreen: destination('boardgames', {stack: 'main', path: 'boardgames'}),
  BoardgameRecommendScreen: child('boardgames', {stack: 'main', path: 'boardgames/guide'}),
  BoardgameExpansionsScreen: child('boardgames', {
    stack: 'main',
    path: 'boardgames/:boardgameID/expansions',
    uuid: true,
  }),
  BoardgameCreateLfgScreen: child('boardgames', {stack: 'main', path: 'boardgames/:boardgameID/createfez', uuid: true}),
  NotificationLogScreen: settingsPage({path: 'notifications', stack: ['common', 'settings']}),
  HuntListScreen: destination('hunts', {stack: 'main', path: 'hunts'}),
  HuntScreen: child('hunts', {path: 'hunt/:huntID', uuid: true}),
  HuntPuzzleScreen: child('hunts', {path: 'puzzle/:puzzleID', uuid: true}),
  UserSelfProfileScreen: destination('profile', {path: 'profile'}),
  EditUserProfileScreen: child('profile', {
    path: 'profile/edit',
    // A moderator's edit of another user's profile.
    aliases: ['profile/edit/:userID([0-9a-fA-F-]{36})'],
  }),
  ModerateChangeUsernameScreen: shared('HomeTab', {path: 'profile/username/edit/:userID', uuid: true}),
  ChangeUsernameScreen: settingsPage({path: 'profile/username/edit'}),
  SettingsScreen: settingsPage({path: 'settings'}),
  PushNotificationSettingsScreen: settingsPage({path: 'settings/pushnotifications'}),
  BackgroundConnectionSettingsScreen: settingsPage({path: 'settings/backgroundconnection'}),
  LoginScreen: settingsPage({path: 'login', stack: ['settings', 'oobe']}),
  UsernameLookupScreen: shared('HomeTab', {path: 'forgotUsername'}),
  ChangePasswordScreen: settingsPage({path: 'resetPassword'}),
  RegisterConductScreen: settingsPage({path: 'conductAgree', stack: ['settings', 'oobe']}),
  RegisterScreen: settingsPage({path: 'createAccount', stack: ['settings', 'oobe']}),
  CreateAltAccountScreen: settingsPage({path: 'createAltAccount'}),
  UserProfileScreen: shared('HomeTab', {path: 'user/:userID', uuid: true}),
  UsernameProfileScreen: shared('HomeTab', {
    path: 'username/:username',
    // The web UI also serves a profile at /profile/:username, beside /profile/edit.
    aliases: ['profile/:username((?!edit(?:/|$))[^/]+)'],
  }),
  UserFavoritesScreen: destination('favorites', {path: 'favorites'}),
  MapScreen: destination('map', {pushed: true, path: 'map/:deckNumber?'}),
  SeamailListScreen: tabRoot('SeamailTab', {
    // The seamail stack's first screen comes from the common list, not from its navigator.
    stack: 'common',
    path: 'seamail',
    // The web UI's pages for the seamail of a privileged account. The constant segment names the account.
    aliases: [':asPrivilegedUser(moderator|communitysupport)/seamail'],
    parse: {asPrivilegedUser: (value: string) => (value === 'communitysupport' ? 'CommunitySupport' : value)},
  }),
  SeamailCreateScreen: shared('SeamailTab', {path: 'seamail/create'}),
  SeamailSearchScreen: shared('SeamailTab', {path: 'seamail/search', push: false}),
  SeamailEditScreen: shared('SeamailTab', {path: 'seamail/:fezID/edit', uuid: true}),
  SeamailChatScreen: shared('SeamailTab', {
    path: 'seamail/:fezID',
    uuid: true,
    query: {schema: SeamailChatQuerySchema, keys: ['initialReadCount', 'asPrivilegedUser']},
    params: FezChatParamsSchema,
  }),
  PrivateEventChatScreen: shared('SeamailTab', {
    path: 'privateevent/:fezID/chat',
    uuid: true,
    query: {schema: ChatQuerySchema, keys: ['initialReadCount']},
    params: FezChatParamsSchema,
  }),
  KrakenTalkReceiveScreen: tabOnly('SeamailTab', {path: 'phonecall/:callID/from/:callerUserID/:callerUsername'}),
  LfgListScreen: tabRoot('LfgTab', {
    path: 'lfg/:endpoint?',
    constraints: {endpoint: LFG_ENDPOINT_PATTERN},
    query: {schema: LfgListQuerySchema, keys: ['onlyNew', 'cruiseDay']},
    parse: {endpoint: parseLfgEndpoint},
    stringify: {endpoint: stringifyLfgEndpoint},
    params: LfgListParamsSchema,
  }),
  LfgCreateScreen: shared('LfgTab', {
    path: 'lfg/create',
    push: false,
    query: {schema: LfgCreateQuerySchema, keys: ['cruiseDay', 'fezType', 'maxCapacity']},
    params: LfgCreateParamsSchema,
  }),
  LfgChatScreen: shared('LfgTab', {
    path: 'lfg/:fezID/chat',
    uuid: true,
    query: {schema: ChatQuerySchema, keys: ['initialReadCount']},
    params: FezChatParamsSchema,
  }),
  LfgEditScreen: shared('LfgTab', {
    path: 'lfg/:fezID/update',
    uuid: true,
    aliases: ['lfg/:fezID([0-9a-fA-F-]{36})/edit'],
    query: {schema: ModerateIntentQuerySchema, keys: ['intent']},
    params: LfgEditParamsSchema,
  }),
  LfgParticipationScreen: shared('LfgTab', {path: 'lfg/:fezID/members', uuid: true, params: FezIDParamsSchema}),
  LfgHelpScreen: shared('LfgTab', {path: 'lfg/faq', push: false}),
  LfgScreen: shared('LfgTab', {path: 'lfg/:fezID', uuid: true, params: FezIDParamsSchema}),
  ScheduleDayScreen: tabRoot('ScheduleTab', {stack: 'common', path: 'events'}),
  ShutternautReportScreen: shared('ScheduleTab', {path: 'events/photographerreport'}),
  EventScreen: shared('ScheduleTab', {path: 'events/:eventID', uuid: true}),
  ScheduleDayPlannerScreen: shared('ScheduleTab', {path: 'dayplanner'}),
  ShutternautCalendarScreen: shared('ScheduleTab', {path: 'dayplanner/shutternauts'}),
  PersonalEventScreen: shared('ScheduleTab', {path: 'privateevent/:eventID', uuid: true}),
  PersonalEventEditScreen: shared('ScheduleTab', {path: 'privateevent/:fezID/update', uuid: true}),
  EventFeedbackFormScreen: child('eventFeedback', {
    path: 'eventfeedback/form/:eventUID',
    // /eventfeedback/form/submitted is the web UI's confirmation page, not an event.
    constraints: {eventUID: '(?!submitted(?:/|$))[^/]+'},
  }),
  EventFeedbackSelectScreen: destination('eventFeedback', {path: 'eventfeedback'}),
  PersonalEventCreateScreen: shared('ScheduleTab', {path: 'privateevent/create'}),
  ForumCategoriesScreen: tabRoot('ForumsTab', {path: 'forums'}),
  ForumCategoryScreen: shared('ForumsTab', {
    path: 'forums/:categoryID',
    push: false,
    uuid: true,
    params: ForumCategoryParamsSchema,
  }),
  ForumPostMentionScreen: shared('ForumsTab', {
    path: 'forumpost/mentions',
    query: {schema: ElevationQuerySchema, keys: ['asPrivilegedUser']},
    params: ForumPostMentionParamsSchema,
  }),
  ForumThreadCreateScreen: shared('ForumsTab', {
    path: 'forums/:categoryId/createForum',
    uuid: true,
    params: ForumThreadCreateParamsSchema,
  }),
  ForumThreadSearchScreen: shared('ForumsTab', {path: 'forum/search', params: ForumThreadSearchParamsSchema}),
  ForumThreadEditScreen: shared('ForumsTab', {
    path: 'forum/:forumID/edit',
    uuid: true,
    query: {schema: ModerateIntentQuerySchema, keys: ['intent']},
    params: ForumThreadEditParamsSchema,
  }),
  ForumPostEditScreen: shared('ForumsTab', {
    path: 'forumpost/edit/:postID',
    constraints: {postID: '[0-9]+'},
    query: {schema: ModerateIntentQuerySchema, keys: ['intent']},
    params: ForumPostEditParamsSchema,
  }),
  ForumFavoritesScreen: tabOnly('ForumsTab', {path: 'forum/favorites', params: ForumRelationParamsSchema}),
  ForumMutesScreen: tabOnly('ForumsTab', {path: 'forum/mutes', params: ForumRelationParamsSchema}),
  ForumOwnedScreen: tabOnly('ForumsTab', {path: 'forum/owned', params: ForumRelationParamsSchema}),
  ForumRecentScreen: tabOnly('ForumsTab', {path: 'forum/recent', params: ForumRelationParamsSchema}),
  ForumUnreadScreen: tabOnly('ForumsTab', {path: 'forum/unread', params: ForumRelationParamsSchema}),
  ForumPostSearchScreen: shared('ForumsTab', {path: 'forumpost/search', params: ForumPostSearchParamsSchema}),
  ForumPostFavoriteScreen: tabOnly('ForumsTab', {path: 'forumpost/favorite'}),
  ForumPostSelfScreen: tabOnly('ForumsTab', {path: 'forumpost/owned', params: ForumPostSelfParamsSchema}),
  ForumThreadPostScreen: shared('ForumsTab', {
    path: 'forum/containingpost/:postID',
    query: {schema: ForumThreadPostQuerySchema, keys: ['asPrivilegedUser']},
    params: ForumThreadPostParamsSchema,
  }),
  ForumThreadScreen: shared('ForumsTab', {
    path: 'forum/:forumID',
    uuid: true,
    query: {schema: ForumThreadQuerySchema, keys: ['initialReadCount', 'initialPostCount', 'asPrivilegedUser']},
    params: ForumThreadParamsSchema,
  }),
  CommunitySupportReportCreateScreen: child('communitySupport', {path: 'communitysupport/newreport'}),
  CommunitySupportReportsScreen: child('communitySupport', {path: 'communitysupport/reports'}),
  CommunitySupportReportScreen: child('communitySupport', {path: 'communitysupport/report/:reportID', uuid: true}),
  CommunitySupportActionLogScreen: child('communitySupport', {path: 'communitysupport/log'}),
  CommunitySupportHomeScreen: destination('communitySupport', {path: 'communitysupport'}),
  ModerateMicroKaraokeSongScreen: shared('HomeTab', {path: 'moderate/microkaraoke/song/:id'}),
  ModerateMicroKaraokeSongsScreen: shared('HomeTab', {path: 'moderate/microkaraoke'}),
  ModerateForumPostScreen: shared('HomeTab', {path: 'moderate/forumpost/:id'}),
  ModerateForumThreadScreen: shared('HomeTab', {path: 'moderate/forum/:id'}),
  ModerateFezPostScreen: shared('HomeTab', {path: 'moderate/fezpost/:id'}),
  ModerateLfgScreen: shared('HomeTab', {path: 'moderate/lfg/:id'}),
  ModerateProfileScreen: shared('HomeTab', {path: 'moderate/userprofile/:id'}),
  ModerateUserScreen: shared('HomeTab', {path: 'moderate/user/:id'}),
  ModeratePhotostreamScreen: shared('HomeTab', {path: 'moderate/photostream/:id'}),
  ModeratePrivateEventScreen: shared('HomeTab', {path: 'moderate/personalevent/:id'}),
  ModerateQuartermasterScreen: shared('HomeTab', {path: 'moderate/quartermaster/:id'}),
  ModeratorLogScreen: child('moderator', {path: 'moderator/log'}),
  ModeratorGuideScreen: child('moderator', {path: 'moderator/guide'}),
  ModeratorReportsScreen: child('moderator', {
    path: 'reports/:closed?',
    parse: {closed: (value?: string) => value === 'closed' || value === 'true'},
    stringify: {closed: (value?: boolean) => (value ? 'closed' : undefined)},
  }),
  ModeratorHomeScreen: destination('moderator', {path: 'moderator'}),
  UserPrivateNoteScreen: shared('HomeTab', {path: 'profile/note/:userID', uuid: true}),
  AccountRecoveryScreen: unlinked(),
  RecoveryKeyScreen: unlinked({stack: ['common', 'settings']}),
  ReportScreen: shared('HomeTab', {
    push: false,
    linkPath: REPORT_LINK_PATH,
    parse: {contentType: (value: string) => REPORT_CONTENT_TYPE_BY_PATH[value]},
    stringify: {contentType: stringifyReportContentType},
  }),
  ReportHelpScreen: shared('HomeTab', {path: 'report/help'}),
  CommunitySupportReportStatusScreen: child('communitySupport', {path: 'communitysupport/report/:reportID/status'}),
  EasterEggScreen: shared('HomeTab', {path: 'easteregg'}),
  ForumThreadUserScreen: shared('ForumsTab', {path: 'forum/user/:userID', uuid: true, params: ForumUserParamsSchema}),
  ForumPostUserScreen: shared('ForumsTab', {path: 'forumpost/user/:userID', uuid: true, params: ForumUserParamsSchema}),
  PhotostreamEventScreen: child('photostream', {path: 'photostream/event/:eventID', uuid: true}),
  PhotostreamUserScreen: child('photostream', {path: 'photostream/user/:userID', uuid: true}),
  ForumPostPinnedScreen: shared('ForumsTab', {
    path: 'forum/:forumID/pinned',
    uuid: true,
    params: ForumPostPinnedParamsSchema,
  }),
  ConfigServerUrlScreen: unlinked(),
  NetworkHelpScreen: shared('HomeTab', {path: 'network/help'}),
  AccountsHelpScreen: shared('HomeTab', {path: 'accounts/help'}),
  ForumPostHashtagScreen: shared('ForumsTab', {
    path: 'forumpost/hashtag/:hashtag',
    params: ForumPostHashtagParamsSchema,
  }),
  FezChatDetailsScreen: shared('LfgTab', {path: 'lfg/:fezID/chat/details', uuid: true, params: FezIDParamsSchema}),
  SeamailAddParticipantScreen: shared('SeamailTab', {path: 'seamail/:fezID/addparticipant', uuid: true}),
  LfgAddParticipantScreen: shared('LfgTab', {
    path: 'lfg/:fezID/addparticipant',
    uuid: true,
    query: {schema: LfgAddParticipantQuerySchema, keys: ['fezType']},
    params: LfgAddParticipantParamsSchema,
  }),
  LfgSettingsScreen: child('settings', {path: 'settings/lfg'}),
  AppearanceSettingsScreen: child('settings', {path: 'settings/appearance'}),
  ImageSettingsScreen: child('settings', {path: 'settings/image'}),
  ShareSettingsScreen: child('settings', {path: 'settings/share'}),
  DraftsSettingsScreen: child('settings', {path: 'settings/drafts'}),
  UserProfileHelpScreen: shared('HomeTab', {path: 'profile/help'}),
  UserProfilesHelpScreen: shared('HomeTab', {path: 'profiles/help'}),
  UserProfileSelfHelpScreen: shared('HomeTab', {path: 'profile/self/help'}),
  UsersListScreen: child('directory', {
    linkPath: ':mode(blocks)',
    parse: {mode: (value: string) => (value === 'blocks' ? 'block' : value)},
    stringify: {mode: (value: string) => (value === 'block' ? 'blocks' : value)},
  }),
  SearchUsersScreen: child('directory', {path: 'directory/search/:mode'}),
  UserDirectoryHelpScreen: shared('HomeTab', {path: 'directory/help'}),
  ForumSettingsScreen: child('settings', {path: 'settings/forum'}),
  TodaySettingsScreen: child('settings', {path: 'settings/today'}),
  ForumHelpScreen: shared('ForumsTab', {path: 'forums/help'}),
  ForumCategoriesHelpScreen: shared('ForumsTab', {path: 'forums/categories/help'}),
  ForumCategoryHelpScreen: shared('ForumsTab', {path: 'forums/category/help'}),
  ForumThreadHelpScreen: shared('ForumsTab', {path: 'forum/help'}),
  ForumThreadCreateHelpScreen: shared('ForumsTab', {path: 'forum/create/help'}),
  ForumThreadSearchHelpScreen: shared('ForumsTab', {path: 'forum/search/help'}),
  ForumPostSearchHelpScreen: shared('ForumsTab', {path: 'forumpost/search/help'}),
  ForumPostMentionHelpScreen: shared('ForumsTab', {path: 'forumpost/mentions/help'}),
  KeywordsHelpScreen: shared('HomeTab', {path: 'keywords/help'}),
  ScheduleHelpScreen: shared('ScheduleTab', {path: 'schedule/help'}),
  ScheduleDayHelpScreen: shared('ScheduleTab', {path: 'schedule/day/help'}),
  ScheduleDayPlannerHelpScreen: shared('ScheduleTab', {path: 'dayplanner/help'}),
  ScheduleImportHelpScreen: shared('ScheduleTab', {path: 'schedule/import/help'}),
  ScheduleOverlapHelpScreen: shared('ScheduleTab', {path: 'schedule/overlap/help'}),
  SeamailHelpScreen: shared('SeamailTab', {path: 'seamail/help'}),
  SeamailListHelpScreen: shared('SeamailTab', {path: 'seamail/list/help'}),
  SeamailSearchHelpScreen: shared('SeamailTab', {path: 'seamail/search/help'}),
  SeamailCreateHelpScreen: shared('SeamailTab', {path: 'seamail/create/help'}),
  ChatSettingsScreen: child('settings', {path: 'settings/chat'}),
  FezChatHelpScreen: shared('SeamailTab', {path: 'chat/help'}),
  FezChatDetailsHelpScreen: shared('SeamailTab', {path: 'chat/details/help'}),
  SiteUILinkScreen: shared('HomeTab', {push: false, linkPath: '*'}),
  PerformerHelpScreen: shared('HomeTab', {path: 'performers/help'}),
  SiteUIHelpScreen: shared('HomeTab', {path: 'siteui/help'}),
  DisabledHelpScreen: shared('HomeTab', {path: 'disabled/help'}),
  LfgListHelpScreen: shared('LfgTab', {path: 'lfg/list/help'}),
  LfgCreateHelpScreen: shared('LfgTab', {path: 'lfg/create/help'}),
  LfgParticipationHelpScreen: shared('LfgTab', {path: 'lfg/members/help'}),
  EventHelpScreen: shared('ScheduleTab', {path: 'events/help'}),
  PersonalEventHelpScreen: shared('ScheduleTab', {path: 'privateevent/help'}),
  TimeZoneHelpScreen: shared('HomeTab', {path: 'time/help'}),
  TimeSettingsScreen: settingsPage({path: 'settings/time', stack: ['common', 'settings']}),
  ScheduleImportScreen: shared('ScheduleTab', {path: 'schedule/import'}),
  CruiseSettingsScreen: settingsPage({path: 'settings/cruise', stack: ['common', 'settings']}),
  EventSearchScreen: shared('ScheduleTab', {path: 'events/search'}),
  EventLocationScreen: shared('ScheduleTab', {path: 'events/location/:location', parse: {cruiseDay: Number}}),
  EventAddPerformerScreen: shared('HomeTab', {path: 'performer/shadow/addtoevent/:eventID', uuid: true}),
  EventPerformersManageScreen: shared('HomeTab', {path: 'admin/performer/event/:eventID', uuid: true}),
  PerformerCreateScreen: unlinked(),
  PerformerEditScreen: child('performers', {path: 'performer/:performerID/edit', uuid: true}),
  EventSettingsScreen: child('settings', {path: 'settings/events'}),
  ScheduleOverlapScreen: shared('ScheduleTab', {path: 'schedule/overlap'}),
  PreRegistrationHelpScreen: shared('HomeTab', {path: 'preregistration/help'}),
  MainHelpScreen: shared('HomeTab', {path: 'main/help'}),
  ShutternautHelpScreen: shared('HomeTab', {path: 'shutternauts/help'}),
  ModeratorHelpScreen: shared('HomeTab', {path: 'moderator/help'}),
  BoardgameHelpScreen: shared('HomeTab', {path: 'boardgames/help'}),
  PhotostreamHelpScreen: shared('HomeTab', {path: 'photostream/help'}),
  QuartermasterHelpScreen: shared('HomeTab', {path: 'quartermaster/help'}),
  CommunitySupportHelpScreen: shared('HomeTab', {path: 'communitysupport/help'}),
  KaraokeHelpScreen: shared('HomeTab', {path: 'karaoke/help'}),
  MicroKaraokeHelpScreen: shared('HomeTab', {path: 'microkaraoke/help'}),
  MapHelpScreen: shared('HomeTab', {path: 'map/help'}),
  CruiseHelpScreen: shared('HomeTab', {path: 'cruise/help'}),
  DailyThemeHelpScreen: shared('HomeTab', {path: 'dailyThemes/help'}),
  DailyThemeScreen: child('dailyThemes', {path: 'dailyThemes/:cruiseDay', parse: {cruiseDay: Number}}),
  EasterEggHelpScreen: shared('HomeTab', {path: 'easteregg/help'}),
  TodayHelpScreen: shared('HomeTab', {path: 'today/help'}),
  LoggingHelpScreen: shared('HomeTab', {path: 'logging/help'}),
  KrakenTalkCreateScreen: unlinked(),
  KrakenTalkActiveCallScreen: unlinked(),
  KrakenTalkHelpScreen: shared('SeamailTab', {path: 'phonecall/help'}),
  AdminHelpScreen: shared('HomeTab', {path: 'admin/help'}),
  AnnouncementHelpScreen: shared('HomeTab', {path: 'announcements/help'}),
  RegistrationCodeHelpScreen: shared('HomeTab', {path: 'admin/regcodes/help'}),
  AdminAnnouncementsScreen: child('admin', {path: 'admin/announcements'}),
  AdminAnnouncementEditScreen: child('admin', {
    path: 'admin/announcement/:announcementID/edit',
    aliases: ['admin/announcement/create'],
    parse: {announcementID: Number},
  }),
  AdminDailyThemeEditScreen: child('dailyThemes', {
    path: 'admin/dailytheme/:themeID/edit',
    aliases: ['admin/dailytheme/create'],
  }),
  AdminClientAppsScreen: child('admin', {path: 'admin/clients'}),
  AdminClientAppEditScreen: child('admin', {
    path: 'admin/clients/:clientAppID/edit',
    aliases: ['admin/clients/create'],
  }),
  AdminClientAppsHelpScreen: shared('HomeTab', {path: 'admin/clients/help'}),
  AdminDailyThemeScheduleScreen: child('dailyThemes', {path: 'admin/dailythemes/schedule'}),
  AdminServerSettingsScreen: child('admin', {path: 'admin/serversettings'}),
  AdminServerSettingsHelpScreen: shared('HomeTab', {path: 'admin/serversettings/help'}),
  AdminFeaturesScreen: child('admin', {path: 'admin/features'}),
  AdminRollupScreen: child('admin', {path: 'admin/rollup'}),
  AdminAuditLogScreen: child('admin', {path: 'admin/auditlog'}),
  AdminAuditLogHelpScreen: shared('HomeTab', {path: 'admin/auditlog/help'}),
  AdminTimeZonesScreen: child('admin', {path: 'admin/timezonechanges'}),
  AdminScheduleScreen: child('admin', {path: 'admin/schedule'}),
  AdminScheduleVerifyScreen: child('admin', {path: 'admin/scheduleverify'}),
  AdminScheduleLogScreen: child('admin', {path: 'admin/schedulelogview/:logID', parse: {logID: Number}}),
  RegCodeStatsScreen: child('regCodes', {path: 'admin/regcodes/stats'}),
  AdminDiscordRegCodeScreen: child('regCodes', {path: 'admin/regcodes/discord/assign'}),
  AdminUserRolesScreen: child('admin', {path: 'admin/userroles/:role?'}),
  AdminAccessLevelsScreen: child('admin', {path: 'admin/accesslevels/:level?'}),
  AdminBulkUserScreen: child('admin', {path: 'admin/bulkuser'}),
  AdminPerformersScreen: child('admin', {path: 'admin/performer/root'}),
  AdminPerformerBulkScreen: child('admin', {path: 'admin/performer/bulk'}),
  AdminPerformerBulkVerifyScreen: child('admin', {path: 'admin/performer/bulk/verify'}),
  AdminPerformerLinkScreen: child('admin', {path: 'admin/performer/link', aliases: ['admin/performer/link/verify']}),
  AdminPerformersHelpScreen: shared('HomeTab', {path: 'admin/performer/help'}),
  AdminKaraokeScreen: child('admin', {path: 'admin/karaoke'}),
  AdminBoardgamesScreen: child('admin', {path: 'admin/boardgames'}),
  HuntEditScreen: child('huntManage', {path: 'admin/hunt/:huntID/edit', aliases: ['admin/hunt/create']}),
  HuntPuzzleEditScreen: child('huntManage', {path: 'admin/hunt/:huntID/puzzle/:puzzleID/edit'}),
  HuntManageHelpScreen: shared('HomeTab', {path: 'admin/hunts/help'}),
  HuntHelpScreen: shared('HomeTab', {path: 'hunts/help'}),
  AdminEventFeedbackScreen: child('admin', {path: 'admin/eventfeedback'}),
  AdminEventFeedbackReportsScreen: child('admin', {path: 'admin/eventfeedback/reports'}),
  AdminEventFeedbackStatsScreen: child('admin', {path: 'admin/eventfeedback/stats'}),
  AdminEventFeedbackReportScreen: child('admin', {path: 'admin/eventfeedback/report/:feedbackID'}),
  AdminDailyReportsScreen: child('admin', {path: 'admin/dailyreports'}),
  AdminDailyReportScreen: child('admin', {path: 'admin/dailyreports/:reportID'}),
  AdminDailyReportCreateScreen: child('admin', {path: 'admin/dailyreports/create'}),
  AdminDailyReportDetailsEditScreen: child('admin', {path: 'admin/dailyreports/:reportID/details'}),
  AdminDailyReportSectionEditScreen: child('admin', {path: 'admin/dailyreports/:reportID/section/:section'}),
  AdminDailyReportsHelpScreen: shared('HomeTab', {path: 'admin/dailyreports/help'}),
  EventFeedbackHelpScreen: shared('HomeTab', {path: 'eventfeedback/help'}),
  NotificationLogHelpScreen: shared('HomeTab', {path: 'notifications/help'}),
  ForumPostAlertwordScreen: tabOnly('ForumsTab', {
    path: 'forumpost/alertword/:alertWord',
    params: ForumPostAlertwordParamsSchema,
  }),
  LfgSearchScreen: tabOnly('LfgTab', {
    path: 'lfg/search/:endpoint?',
    constraints: {endpoint: LFG_ENDPOINT_PATTERN},
    parse: {endpoint: parseLfgEndpoint},
    stringify: {endpoint: stringifyLfgEndpoint},
    params: LfgSearchParamsSchema,
  }),
  MainSettingsScreen: destination('settings', {stack: 'main'}),
  PhotostreamImageCreateScreen: unlinked({stack: 'main'}),
  MicroKaraokeSongScreen: unlinked({stack: 'main'}),
  PerformerSearchScreen: child('performers', {stack: 'main', path: 'performers/search'}),
  BoardgameScreen: child('boardgames', {stack: 'main', path: 'boardgames/:boardgameID', uuid: true}),
  BoardgameSearchScreen: child('boardgames', {stack: 'main', path: 'boardgames/search'}),
  OobeLocationScreen: unlinked({stack: 'oobe'}),
  OobeServerScreen: unlinked({stack: 'oobe'}),
  OobeAccountScreen: unlinked({stack: 'oobe'}),
  OobeFinishScreen: unlinked({stack: 'oobe'}),
  OobeSessionScreen: unlinked({stack: 'oobe'}),
  OobePermissionsScreen: unlinked({stack: 'oobe'}),
  OobePreregistrationScreen: unlinked({stack: 'oobe'}),
  OobeStackNavigator: root(),
  RootContentScreen: root(),
  TestErrorScreen: unlinked({stack: 'settings'}),
  FormGalleryScreen: unlinked({stack: 'settings'}),
  TodayCardGalleryScreen: unlinked({stack: 'settings'}),
  SocketSettingsScreen: settingsPage({path: 'settings/socket'}),
  OobeSettingsScreen: settingsPage({path: 'settings/oobe'}),
  AccountManagementScreen: settingsPage({path: 'settings/accountmanagement'}),
  FeatureSettingsScreen: settingsPage({path: 'settings/features'}),
  NotificationPollerSettingsScreen: settingsPage({path: 'settings/notificationpoller'}),
  LoadingSettingScreen: settingsPage({path: 'settings/loading'}),
  UserInfoSettingsScreen: settingsPage({path: 'settings/userinfo'}),
  AboutSettingsScreen: settingsPage({path: 'settings/about'}),
  QuerySettingsScreen: settingsPage({path: 'settings/query'}),
  QueryKeysSettingsScreen: settingsPage({path: 'settings/query/keys'}),
  QueryDataSettingsScreen: unlinked({stack: 'settings'}),
  AccountsSettingsScreen: settingsPage({path: 'settings/accounts'}),
  SessionDetailsScreen: settingsPage({path: 'settings/accounts/:sessionID'}),
  LoggingSettingsScreen: settingsPage({path: 'settings/logging'}),
  CheckpointSettingScreen: settingsPage({path: 'settings/checkpoint'}),
  CheckpointPreviewSettingScreen: unlinked({stack: 'settings'}),
  LogViewerScreen: unlinked({stack: 'settings'}),
} satisfies Record<ScreenName, RouteSpec>;
