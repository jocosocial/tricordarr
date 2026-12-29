import {FezType} from '#src/Enums/FezType';
import type {ReportContentType} from '#src/Enums/ReportContentType';
import {FezTypeHelpers} from '#src/Helpers/Enums/FezTypeHelpers';
import {getAliases, getPath, getPathStringify} from '#src/Libraries/RouteDefinitions';
import type {AdminEventFeedbackReportsQuery} from '#src/Navigation/RouteParams/AdminRouteParams';
import type {ElevationQuery, ModerateIntentQuery} from '#src/Navigation/RouteParams/CommonRouteParams';
import type {
  ForumPostSearchQuery,
  ForumRelationQuery,
  ForumThreadPostQuery,
  ForumThreadQuery,
  ForumThreadSearchQuery,
} from '#src/Navigation/RouteParams/ForumRouteParams';
import type {
  ChatQuery,
  LfgAddParticipantQuery,
  LfgCreateQuery,
  LfgListQuery,
  SeamailChatQuery,
} from '#src/Navigation/RouteParams/LfgRouteParams';
import type {KaraokeLogPerformanceQuery, QuartermasterCreateQuery} from '#src/Navigation/RouteParams/MainRouteParams';
import type {CommunitySupportReportStatusQuery} from '#src/Navigation/RouteParams/ModerationRouteParams';
import type {
  AccountFormQuery,
  EditUserProfileQuery,
  MapQuery,
  PerformerCreateQuery,
  PerformerQuery,
  PerformerSearchQuery,
  RecoveryKeyQuery,
  SiteUIQuery,
} from '#src/Navigation/RouteParams/ProfileRouteParams';
import type {
  EventFeedbackHelpQuery,
  EventHelpQuery,
  EventLocationQuery,
  KrakenTalkActiveCallQuery,
  KrakenTalkCreateQuery,
  PersonalEventCreateQuery,
  ScheduleDayPlannerQuery,
  ScheduleDayQuery,
  ScheduleOverlapQuery,
  SeamailCreateQuery,
  SeamailListQuery,
  SeamailSearchQuery,
} from '#src/Navigation/RouteParams/ScheduleRouteParams';
import type {
  OobeAccountQuery,
  OobeServerQuery,
  OobeSessionQuery,
} from '#src/Navigation/RouteParams/SettingsRouteParams';
import type {ScreenName, ScreenParams} from '#src/Navigation/RouteTable/RouteTypes';
import type {FezData} from '#src/Structs/ControllerStructs';
import type {LfgListEndpoint} from '#src/Types';

/** What the SiteUI web view opens: a page of the site, in its moderator or admin section, as `SiteUIScreen` reads it. */
type SiteUIOptions = SiteUIQuery & {resource?: string; id?: string; action?: string; timestamp?: string};

/** A value a path or its query can carry. */
type PathValue = string | number | boolean;

/** The query of a path: undefined entries are left off, and an array repeats its key. */
type PathQuery = Record<string, PathValue | PathValue[] | undefined>;

/**
 * Fill a screen's path pattern (`forum/:forumID`) from the route table (`getPath`) with its path params. Values are
 * percent-encoded, so an ID or username with a reserved character stays one segment. An optional param left out drops
 * its segment (`lfg/:endpoint?` gives `/lfg`). Throws for a required param that is missing, which is a bug in a
 * builder below.
 *
 * @param screen The screen whose pattern to fill.
 * @param params The path params by name.
 */
export const fillPath = (screen: string, params: Record<string, string | number | undefined> = {}): string => {
  const path = getPath(screen).replace(/\/?:(\w+)(\?)?/g, (_match, name: string, optional?: string) => {
    const value = params[name];
    if (value === undefined) {
      if (optional) {
        return '';
      }
      throw new Error(`[AppPaths.ts] Path "${getPath(screen)}" of "${screen}" needs the param "${name}".`);
    }
    return `/${encodeURIComponent(String(value))}`;
  });
  return `/${path}`;
};

/**
 * Append a query to a path. Booleans and numbers are written as `true`/`false` and decimal, the forms
 * `QueryDecoding` reads back; a string is percent-encoded. Entries whose value is undefined are left off, and a path
 * with no entries is returned as it was.
 *
 * @param path The path, which must not already have a query.
 * @param query The query values by name.
 */
export const withQuery = (path: string, query?: PathQuery): string => {
  const pairs: string[] = [];
  for (const [key, value] of Object.entries(query ?? {})) {
    for (const item of Array.isArray(value) ? value : [value]) {
      if (item !== undefined) {
        pairs.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(item))}`);
      }
    }
  }
  return pairs.length > 0 ? `${path}?${pairs.join('&')}` : path;
};

/**
 * The path of a screen for its params, derived from its route table entry: the params the pattern names fill it (through
 * the entry's `stringify`, so the LFG list's `owner` is `owned` and its default list has no segment), and every other
 * param goes on the query. A param the screen does not have is a type error.
 *
 * @param screen The screen to build the path of.
 * @param params The screen's params that a URL can carry.
 */
export const buildPath = <K extends ScreenName>(
  screen: K,
  params: Partial<NonNullable<ScreenParams<K>>> = {},
): string => {
  const pathNames = [...getPath(screen).matchAll(/:(\w+)/g)].map(match => match[1]);
  const stringify = getPathStringify(screen);
  const pathParams: Record<string, string | number | undefined> = {};
  const query: PathQuery = {};
  for (const [name, value] of Object.entries(params) as [string, PathValue | PathValue[] | undefined][]) {
    if (!pathNames.includes(name)) {
      query[name] = value;
    } else if (value !== undefined && stringify[name]) {
      pathParams[name] = stringify[name](value) as string | number | undefined;
    } else {
      pathParams[name] = value as string | number | undefined;
    }
  }
  return withQuery(fillPath(screen, pathParams), query);
};

/**
 * The path of a screen by its first alias in the route table, for a screen that two patterns open: an edit screen's
 * `create` alias opens the same screen with no ID. Throws for a screen without an alias, which is a bug in a builder.
 *
 * @param screen The screen whose alias to use.
 */
export const buildAliasPath = (screen: ScreenName): string => {
  const alias = getAliases(screen)[0];
  if (alias === undefined) {
    throw new Error(`[AppPaths.ts] Screen "${screen}" has no alias in the route table.`);
  }
  return `/${alias}`;
};

/**
 * The paths of the app's screens, typed per screen, so a call site names a screen and its params and never
 * concatenates a string. Every path comes from the route table, so it is written once and a link from outside the
 * app, `resolveInAppLink` and a builder here agree on it. Hand one to `useOpenPath` (or `openPath` outside a
 * component); a unit test resolves each back to its screen and params.
 *
 * Params that are not part of a path go on its query. They are limited to ones a URL can carry: IDs and other
 * strings, numbers, booleans and enum values, which the linking config reads back to the type the screen expects.
 * One-time effects (an `intent` that carries a timestamp) are not here; they are not part of where a screen is.
 */
export const AppPaths = {
  // Forum
  forumCategories: () => buildPath('ForumCategoriesScreen'),
  forumCategory: (categoryID: string) => buildPath('ForumCategoryScreen', {categoryID}),
  forumThread: (forumID: string, query?: ForumThreadQuery) => buildPath('ForumThreadScreen', {forumID, ...query}),
  /** A thread opened at one post, which is selected by `postID`. */
  forumThreadPost: (postID: string | number, query?: ForumThreadPostQuery) =>
    buildPath('ForumThreadPostScreen', {postID: String(postID), ...query}),
  /** The new thread form of a category. */
  forumThreadCreate: (categoryID: string) => buildPath('ForumThreadCreateScreen', {categoryId: categoryID}),
  forumThreadEdit: (forumID: string, query?: ModerateIntentQuery) =>
    buildPath('ForumThreadEditScreen', {forumID, ...query}),
  forumPostEdit: (postID: string | number, query?: ModerateIntentQuery) =>
    buildPath('ForumPostEditScreen', {postID: String(postID), ...query}),
  forumThreadSearch: (query?: ForumThreadSearchQuery) => buildPath('ForumThreadSearchScreen', query),
  forumPostSearch: (query?: ForumPostSearchQuery) => buildPath('ForumPostSearchScreen', query),
  /** The posts that mention the user, or the privileged account in `asPrivilegedUser`. */
  forumPostMentions: (query?: ElevationQuery) => buildPath('ForumPostMentionScreen', query),
  forumFavorites: (query?: ForumRelationQuery) => buildPath('ForumFavoritesScreen', query),
  forumMutes: (query?: ForumRelationQuery) => buildPath('ForumMutesScreen', query),
  forumOwned: (query?: ForumRelationQuery) => buildPath('ForumOwnedScreen', query),
  forumRecent: (query?: ForumRelationQuery) => buildPath('ForumRecentScreen', query),
  forumUnread: (query?: ForumRelationQuery) => buildPath('ForumUnreadScreen', query),
  forumPostFavorites: () => buildPath('ForumPostFavoriteScreen'),
  forumPostSelf: () => buildPath('ForumPostSelfScreen'),

  // LFG
  /** An LFG list. Without an endpoint it is the default (`all`). */
  lfgList: (endpoint?: LfgListEndpoint, query?: LfgListQuery) => buildPath('LfgListScreen', {endpoint, ...query}),
  lfgCreate: (query?: LfgCreateQuery) => buildPath('LfgCreateScreen', query),
  lfg: (fezID: string) => buildPath('LfgScreen', {fezID}),
  lfgChat: (fezID: string, query?: ChatQuery) => buildPath('LfgChatScreen', {fezID, ...query}),
  lfgEdit: (fezID: string, query?: ModerateIntentQuery) => buildPath('LfgEditScreen', {fezID, ...query}),
  lfgParticipation: (fezID: string) => buildPath('LfgParticipationScreen', {fezID}),
  lfgHelp: () => buildPath('LfgHelpScreen'),

  // Chats and events that LFG and the forum link to
  privateEventChat: (fezID: string, query?: ChatQuery) => buildPath('PrivateEventChatScreen', {fezID, ...query}),
  seamailChat: (fezID: string, query?: SeamailChatQuery) => buildPath('SeamailChatScreen', {fezID, ...query}),
  personalEvent: (eventID: string) => buildPath('PersonalEventScreen', {eventID}),
  /**
   * The chat of a fez, by its type: an LFG's, a private event's, or otherwise a seamail's (the only one that takes an
   * elevation).
   */
  fezChat: (fezID: string, fezType: FezType, query?: SeamailChatQuery) => {
    if (FezTypeHelpers.isLFGType(fezType)) {
      return AppPaths.lfgChat(fezID, {initialReadCount: query?.initialReadCount});
    }
    if (fezType === FezType.privateEvent) {
      return AppPaths.privateEventChat(fezID, {initialReadCount: query?.initialReadCount});
    }
    return AppPaths.seamailChat(fezID, query);
  },
  /**
   * The screen a fez chat belongs to: its LFG or its private event. Undefined for a seamail, which has no parent.
   */
  fezParent: (fez: Pick<FezData, 'fezID' | 'fezType'>) => {
    if (FezTypeHelpers.isLFGType(fez.fezType)) {
      return AppPaths.lfg(fez.fezID);
    }
    return fez.fezType === FezType.privateEvent ? AppPaths.personalEvent(fez.fezID) : undefined;
  },

  // Settings. A page is a screen of the current stack when that stack registers it, else it opens in the Settings destination's tab with the Settings root beneath it.
  settings: () => buildPath('SettingsScreen'),
  /** The login form, optionally pre-filled with a server and username (sign a revoked account back in). */
  login: (query?: AccountFormQuery) => buildPath('LoginScreen', query),
  /** The Code of Conduct agreement that starts creating an account. */
  registerConduct: (query?: AccountFormQuery) => buildPath('RegisterConductScreen', query),
  /** The account form that follows the Code of Conduct agreement. */
  register: (query?: AccountFormQuery) => buildPath('RegisterScreen', query),
  accountManagement: () => buildPath('AccountManagementScreen'),
  accountsSettings: () => buildPath('AccountsSettingsScreen'),
  changeUsername: () => buildPath('ChangeUsernameScreen'),
  changePassword: () => buildPath('ChangePasswordScreen'),
  createAltAccount: () => buildPath('CreateAltAccountScreen'),
  userInfoSettings: () => buildPath('UserInfoSettingsScreen'),
  sessionDetails: (sessionID: string) => buildPath('SessionDetailsScreen', {sessionID}),
  queryKeysSettings: () => buildPath('QueryKeysSettingsScreen'),
  cruiseSettings: () => buildPath('CruiseSettingsScreen'),
  timeSettings: () => buildPath('TimeSettingsScreen'),
  eventSettings: () => buildPath('EventSettingsScreen'),
  imageSettings: () => buildPath('ImageSettingsScreen'),
  chatSettings: () => buildPath('ChatSettingsScreen'),
  forumSettings: () => buildPath('ForumSettingsScreen'),
  lfgSettings: () => buildPath('LfgSettingsScreen'),
  loggingHelp: () => buildPath('LoggingHelpScreen'),
  backgroundConnectionSettings: () => buildPath('BackgroundConnectionSettingsScreen'),
  pushNotificationSettings: () => buildPath('PushNotificationSettingsScreen'),

  // Users, forums and other
  aboutTricordarr: () => buildPath('AboutTricordarrScreen'),
  aboutTwitarr: () => buildPath('AboutTwitarrScreen'),
  alertKeywords: () => buildPath('AlertKeywordsScreen'),
  easterEgg: () => buildPath('EasterEggScreen'),
  editUserProfile: (query?: EditUserProfileQuery) => buildPath('EditUserProfileScreen', query),
  forumPostAlertword: (alertWord: string) => buildPath('ForumPostAlertwordScreen', {alertWord}),
  forumPostHashtag: (hashtag: string) => buildPath('ForumPostHashtagScreen', {hashtag}),
  forumPostPinned: (forumID: string) => buildPath('ForumPostPinnedScreen', {forumID}),
  forumPostUser: (userID: string) => buildPath('ForumPostUserScreen', {userID}),
  forumThreadUser: (userID: string) => buildPath('ForumThreadUserScreen', {userID}),
  map: (query?: MapQuery) => buildPath('MapScreen', query),
  muteKeywords: () => buildPath('MuteKeywordsScreen'),
  privacy: () => buildPath('PrivacyScreen'),
  userPrivateNote: (userID: string) => buildPath('UserPrivateNoteScreen', {userID}),
  userProfile: (userID: string) => buildPath('UserProfileScreen', {userID}),
  usernameProfile: (username: string) => buildPath('UsernameProfileScreen', {username}),

  // Help
  accountsHelp: () => buildPath('AccountsHelpScreen'),
  adminAuditLogHelp: () => buildPath('AdminAuditLogHelpScreen'),
  adminClientAppsHelp: () => buildPath('AdminClientAppsHelpScreen'),
  adminLocationsHelp: () => buildPath('AdminLocationsHelpScreen'),
  adminDailyReportsHelp: () => buildPath('AdminDailyReportsHelpScreen'),
  adminHelp: () => buildPath('AdminHelpScreen'),
  adminPerformersHelp: () => buildPath('AdminPerformersHelpScreen'),
  adminServerSettingsHelp: () => buildPath('AdminServerSettingsHelpScreen'),
  announcementHelp: () => buildPath('AnnouncementHelpScreen'),
  boardgameHelp: () => buildPath('BoardgameHelpScreen'),
  communitySupportHelp: () => buildPath('CommunitySupportHelpScreen'),
  cruiseHelp: () => buildPath('CruiseHelpScreen'),
  dailyThemeHelp: () => buildPath('DailyThemeHelpScreen'),
  disabledHelp: () => buildPath('DisabledHelpScreen'),
  easterEggHelp: () => buildPath('EasterEggHelpScreen'),
  eventFeedbackHelp: (query?: EventFeedbackHelpQuery) => buildPath('EventFeedbackHelpScreen', query),
  eventHelp: (query?: EventHelpQuery) => buildPath('EventHelpScreen', query),
  fezChatDetailsHelp: () => buildPath('FezChatDetailsHelpScreen'),
  fezChatHelp: () => buildPath('FezChatHelpScreen'),
  forumCategoriesHelp: () => buildPath('ForumCategoriesHelpScreen'),
  forumCategoryHelp: () => buildPath('ForumCategoryHelpScreen'),
  forumHelp: () => buildPath('ForumHelpScreen'),
  forumPostMentionHelp: () => buildPath('ForumPostMentionHelpScreen'),
  forumPostSearchHelp: () => buildPath('ForumPostSearchHelpScreen'),
  forumThreadCreateHelp: () => buildPath('ForumThreadCreateHelpScreen'),
  forumThreadHelp: () => buildPath('ForumThreadHelpScreen'),
  forumThreadSearchHelp: () => buildPath('ForumThreadSearchHelpScreen'),
  huntHelp: () => buildPath('HuntHelpScreen'),
  huntManageHelp: () => buildPath('HuntManageHelpScreen'),
  karaokeHelp: () => buildPath('KaraokeHelpScreen'),
  keywordsHelp: () => buildPath('KeywordsHelpScreen'),
  krakenTalkHelp: () => buildPath('KrakenTalkHelpScreen'),
  lfgCreateHelp: () => buildPath('LfgCreateHelpScreen'),
  lfgListHelp: () => buildPath('LfgListHelpScreen'),
  lfgParticipationHelp: () => buildPath('LfgParticipationHelpScreen'),
  mainHelp: () => buildPath('MainHelpScreen'),
  mapHelp: () => buildPath('MapHelpScreen'),
  microKaraokeHelp: () => buildPath('MicroKaraokeHelpScreen'),
  moderatorHelp: () => buildPath('ModeratorHelpScreen'),
  networkHelp: () => buildPath('NetworkHelpScreen'),
  notificationLog: () => buildPath('NotificationLogScreen'),
  notificationLogHelp: () => buildPath('NotificationLogHelpScreen'),
  performerHelp: () => buildPath('PerformerHelpScreen'),
  personalEventHelp: () => buildPath('PersonalEventHelpScreen'),
  photostreamHelp: () => buildPath('PhotostreamHelpScreen'),
  preRegistrationHelp: () => buildPath('PreRegistrationHelpScreen'),
  quartermasterHelp: () => buildPath('QuartermasterHelpScreen'),
  registrationCodeHelp: () => buildPath('RegistrationCodeHelpScreen'),
  reportHelp: () => buildPath('ReportHelpScreen'),
  scheduleDayHelp: () => buildPath('ScheduleDayHelpScreen'),
  scheduleDayPlannerHelp: () => buildPath('ScheduleDayPlannerHelpScreen'),
  scheduleDayPlannerSubscribe: () => buildPath('ScheduleDayPlannerSubscribeScreen'),
  scheduleHelp: () => buildPath('ScheduleHelpScreen'),
  scheduleImportHelp: () => buildPath('ScheduleImportHelpScreen'),
  scheduleOverlapHelp: () => buildPath('ScheduleOverlapHelpScreen'),
  seamailCreateHelp: () => buildPath('SeamailCreateHelpScreen'),
  seamailHelp: () => buildPath('SeamailHelpScreen'),
  seamailListHelp: () => buildPath('SeamailListHelpScreen'),
  seamailSearchHelp: () => buildPath('SeamailSearchHelpScreen'),
  shutternautHelp: () => buildPath('ShutternautHelpScreen'),
  siteUIHelp: () => buildPath('SiteUIHelpScreen'),
  timeZoneHelp: () => buildPath('TimeZoneHelpScreen'),
  todayHelp: () => buildPath('TodayHelpScreen'),
  userDirectoryHelp: () => buildPath('UserDirectoryHelpScreen'),
  userProfileHelp: () => buildPath('UserProfileHelpScreen'),
  userProfileSelfHelp: () => buildPath('UserProfileSelfHelpScreen'),
  userProfilesHelp: () => buildPath('UserProfilesHelpScreen'),

  // Admin
  adminAnnouncementEdit: (announcementID: number) => buildPath('AdminAnnouncementEditScreen', {announcementID}),
  adminClientAppEdit: (clientAppID: string) => buildPath('AdminClientAppEditScreen', {clientAppID}),
  adminLocationEdit: (locationID: string) => buildPath('AdminLocationEditScreen', {locationID}),
  adminDailyReportCreate: () => buildPath('AdminDailyReportCreateScreen'),
  adminDailyReportDetailsEdit: (reportID: string) => buildPath('AdminDailyReportDetailsEditScreen', {reportID}),
  adminDailyReport: (reportID: string) => buildPath('AdminDailyReportScreen', {reportID}),
  adminDailyReportSectionEdit: (
    reportID: string,
    section: NonNullable<ScreenParams<'AdminDailyReportSectionEditScreen'>>['section'],
  ) => buildPath('AdminDailyReportSectionEditScreen', {reportID, section}),
  adminDailyThemeEdit: (themeID: string) => buildPath('AdminDailyThemeEditScreen', {themeID}),
  adminDailyThemeSchedule: () => buildPath('AdminDailyThemeScheduleScreen'),
  adminEventFeedbackReport: (feedbackID: string) => buildPath('AdminEventFeedbackReportScreen', {feedbackID}),
  adminEventFeedbackReports: (query?: AdminEventFeedbackReportsQuery) =>
    buildPath('AdminEventFeedbackReportsScreen', query),
  adminEventFeedbackStats: () => buildPath('AdminEventFeedbackStatsScreen'),
  /** Opens the form that adds an official performer. */
  adminPerformerCreate: () => buildPath('AdminPerformerEditScreen'),
  adminPerformerEdit: (performerID: string) => buildPath('AdminPerformerEditScreen', {performer: performerID}),
  adminPerformerBulkVerify: () => buildPath('AdminPerformerBulkVerifyScreen'),
  adminScheduleLog: (logID: number) => buildPath('AdminScheduleLogScreen', {logID}),
  adminSchedule: () => buildPath('AdminScheduleScreen'),
  adminScheduleManage: () => buildPath('AdminScheduleManageScreen'),
  adminScheduleLogList: () => buildPath('AdminScheduleLogListScreen'),
  adminScheduleHelp: () => buildPath('AdminScheduleHelpScreen'),
  adminScheduleVerify: () => buildPath('AdminScheduleVerifyScreen'),
  regCodeStats: () => buildPath('RegCodeStatsScreen'),
  userRegCode: (userID: string) => buildPath('UserRegCodeScreen', {userID}),
  /** Opens the form that creates an announcement. */
  adminAnnouncementCreate: () => buildAliasPath('AdminAnnouncementEditScreen'),
  /** Opens the form that creates a daily theme. */
  adminDailyThemeCreate: () => buildAliasPath('AdminDailyThemeEditScreen'),
  /** Opens the form that registers a client app. */
  adminClientAppCreate: () => buildAliasPath('AdminClientAppEditScreen'),
  /** Opens the form that adds a custom location. */
  adminLocationCreate: () => buildAliasPath('AdminLocationEditScreen'),
  /** Opens the form that creates a hunt. */
  huntCreate: () => buildAliasPath('HuntEditScreen'),

  // Boardgames
  boardgameCreateLfg: (boardgameID: string) => buildPath('BoardgameCreateLfgScreen', {boardgameID}),
  diningMenu: (menuID: string) => buildPath('DiningMenuScreen', {menuID}),
  diningVenue: (venueKey: string) => buildPath('DiningVenueScreen', {venueKey}),
  boardgameExpansions: (boardgameID: string) => buildPath('BoardgameExpansionsScreen', {boardgameID}),
  boardgameRecommend: () => buildPath('BoardgameRecommendScreen'),
  boardgame: (boardgameID: string) => buildPath('BoardgameScreen', {boardgameID}),
  boardgameSearch: () => buildPath('BoardgameSearchScreen'),

  // Moderation and community support
  communitySupportReportCreate: () => buildPath('CommunitySupportReportCreateScreen'),
  communitySupportReport: (reportID: string) => buildPath('CommunitySupportReportScreen', {reportID}),
  communitySupportReportStatus: (reportID: string, query?: CommunitySupportReportStatusQuery) =>
    buildPath('CommunitySupportReportStatusScreen', {reportID, ...query}),
  moderateChangeUsername: (userID: string) => buildPath('ModerateChangeUsernameScreen', {userID}),
  moderateFezPost: (id: string) => buildPath('ModerateFezPostScreen', {id}),
  moderateForumPost: (id: string) => buildPath('ModerateForumPostScreen', {id}),
  moderateForumThread: (id: string) => buildPath('ModerateForumThreadScreen', {id}),
  moderateLfg: (id: string) => buildPath('ModerateLfgScreen', {id}),
  moderatePhotostream: (id: string) => buildPath('ModeratePhotostreamScreen', {id}),
  moderatePrivateEvent: (id: string) => buildPath('ModeratePrivateEventScreen', {id}),
  moderateProfile: (id: string) => buildPath('ModerateProfileScreen', {id}),
  moderateUser: (id: string) => buildPath('ModerateUserScreen', {id}),

  // Schedule, chats and photostream
  dailyTheme: (cruiseDay: number) => buildPath('DailyThemeScreen', {cruiseDay}),
  eventFeedbackForm: (eventUID: string) => buildPath('EventFeedbackFormScreen', {eventUID}),
  eventLocation: (location: string, query?: EventLocationQuery) =>
    buildPath('EventLocationScreen', {location, ...query}),
  event: (eventID: string) => buildPath('EventScreen', {eventID}),
  eventSearch: () => buildPath('EventSearchScreen'),
  fezChatDetails: (fezID: string) => buildPath('FezChatDetailsScreen', {fezID}),
  personalEventCreate: (query?: PersonalEventCreateQuery) => buildPath('PersonalEventCreateScreen', query),
  personalEventEdit: (fezID: string, query?: ModerateIntentQuery) =>
    buildPath('PersonalEventEditScreen', {fezID, ...query}),
  photostreamEvent: (eventID: string) => buildPath('PhotostreamEventScreen', {eventID}),
  photostreamUser: (userID: string) => buildPath('PhotostreamUserScreen', {userID}),
  scheduleDayPlanner: (query?: ScheduleDayPlannerQuery) => buildPath('ScheduleDayPlannerScreen', query),
  scheduleImport: () => buildPath('ScheduleImportScreen'),
  scheduleOverlap: (query?: ScheduleOverlapQuery) => buildPath('ScheduleOverlapScreen', query),
  scheduleRooms: () => buildPath('ScheduleRoomsScreen'),
  seamailAddParticipant: (fezID: string) => buildPath('SeamailAddParticipantScreen', {fezID}),
  seamailCreate: (query?: SeamailCreateQuery) => buildPath('SeamailCreateScreen', query),
  seamailEdit: (fezID: string, query?: ModerateIntentQuery) => buildPath('SeamailEditScreen', {fezID, ...query}),
  seamailSearch: (query?: SeamailSearchQuery) => buildPath('SeamailSearchScreen', query),

  // Main destinations
  eventAddPerformer: (eventID: string) => buildPath('EventAddPerformerScreen', {eventID}),
  eventPerformersManage: (eventID: string) => buildPath('EventPerformersManageScreen', {eventID}),
  huntEdit: (huntID: string) => buildPath('HuntEditScreen', {huntID}),
  huntPuzzleEdit: (huntID: string, puzzleID: string) => buildPath('HuntPuzzleEditScreen', {huntID, puzzleID}),
  huntPuzzle: (puzzleID: string) => buildPath('HuntPuzzleScreen', {puzzleID}),
  hunt: (huntID: string) => buildPath('HuntScreen', {huntID}),
  karaokeFavoritesList: () => buildPath('KaraokeFavoritesListScreen'),
  karaokeLogPerformance: (songID: string, query: KaraokeLogPerformanceQuery) =>
    buildPath('KaraokeLogPerformanceScreen', {songID, ...query}),
  karaokeSearch: () => buildPath('KaraokeSearchScreen'),
  moderateMicroKaraokeSong: (id: string) => buildPath('ModerateMicroKaraokeSongScreen', {id}),
  moderateQuartermaster: (id: string) => buildPath('ModerateQuartermasterScreen', {id}),
  performerEdit: (performerID: string, query?: PerformerQuery) =>
    buildPath('PerformerEditScreen', {performerID, ...query}),
  performer: (id: string, query?: PerformerQuery) => buildPath('PerformerScreen', {id, ...query}),
  performerSelf: () => buildPath('PerformerSelfScreen'),
  performers: () => buildPath('PerformerListScreen'),
  performerSearch: (query?: PerformerSearchQuery) => buildPath('PerformerSearchScreen', query),
  quartermasterCreate: (query?: QuartermasterCreateQuery) => buildPath('QuartermasterCreateScreen', query),
  quartermasterEdit: (itemID: string, query?: ModerateIntentQuery) =>
    buildPath('QuartermasterEditScreen', {itemID, ...query}),
  quartermasterItem: (itemID: string) => buildPath('QuartermasterItemScreen', {itemID}),

  // Other
  lfgAddParticipant: (fezID: string, query: LfgAddParticipantQuery) =>
    buildPath('LfgAddParticipantScreen', {fezID, ...query}),
  lfgSearch: (endpoint?: NonNullable<ScreenParams<'LfgSearchScreen'>>['endpoint']) =>
    buildPath('LfgSearchScreen', {endpoint}),

  // Screens that menus, lists and the setup flow open
  aboutSettings: () => buildPath('AboutSettingsScreen'),
  adminAccessLevels: (level?: NonNullable<ScreenParams<'AdminAccessLevelsScreen'>>['level']) =>
    buildPath('AdminAccessLevelsScreen', {level}),
  adminAnnouncements: () => buildPath('AdminAnnouncementsScreen'),
  adminAuditLog: () => buildPath('AdminAuditLogScreen'),
  adminBoardgames: () => buildPath('AdminBoardgamesScreen'),
  adminBulkUser: () => buildPath('AdminBulkUserScreen'),
  adminClientApps: () => buildPath('AdminClientAppsScreen'),
  adminDailyReports: () => buildPath('AdminDailyReportsScreen'),
  adminDiscordRegCode: () => buildPath('AdminDiscordRegCodeScreen'),
  adminEventFeedback: () => buildPath('AdminEventFeedbackScreen'),
  adminFeatures: () => buildPath('AdminFeaturesScreen'),
  adminKaraoke: () => buildPath('AdminKaraokeScreen'),
  adminLocations: () => buildPath('AdminLocationsScreen'),
  adminLocationsSched: () => buildPath('AdminLocationsSchedScreen'),
  adminLocationsSchedVerify: () => buildPath('AdminLocationsSchedVerifyScreen'),
  adminPerformerBulk: () => buildPath('AdminPerformerBulkScreen'),
  adminPerformerLink: () => buildPath('AdminPerformerLinkScreen'),
  adminPerformers: () => buildPath('AdminPerformersScreen'),
  adminRollup: () => buildPath('AdminRollupScreen'),
  adminServerSettings: () => buildPath('AdminServerSettingsScreen'),
  adminTimeZones: () => buildPath('AdminTimeZonesScreen'),
  adminUserRoles: (role?: NonNullable<ScreenParams<'AdminUserRolesScreen'>>['role']) =>
    buildPath('AdminUserRolesScreen', {role}),
  appearanceSettings: () => buildPath('AppearanceSettingsScreen'),
  checkpointSetting: () => buildPath('CheckpointSettingScreen'),
  communitySupportActionLog: () => buildPath('CommunitySupportActionLogScreen'),
  communitySupportReports: () => buildPath('CommunitySupportReportsScreen'),
  configServerUrl: () => buildPath('ConfigServerUrlScreen'),
  dailyThemes: () => buildPath('DailyThemesScreen'),
  draftsSettings: () => buildPath('DraftsSettingsScreen'),
  featureSettings: () => buildPath('FeatureSettingsScreen'),
  formGallery: () => buildPath('FormGalleryScreen'),
  loggingSettings: () => buildPath('LoggingSettingsScreen'),
  home: () => buildPath('MainScreen'),
  moderateMicroKaraokeSongs: () => buildPath('ModerateMicroKaraokeSongsScreen'),
  moderatorGuide: () => buildPath('ModeratorGuideScreen'),
  moderatorLog: () => buildPath('ModeratorLogScreen'),
  moderatorReports: (closed?: boolean) => buildPath('ModeratorReportsScreen', {closed}),
  notificationPollerSettings: () => buildPath('NotificationPollerSettingsScreen'),
  oobeFinish: () => buildPath('OobeFinishScreen'),
  oobeLocation: () => buildPath('OobeLocationScreen'),
  oobePermissions: () => buildPath('OobePermissionsScreen'),
  oobeSettings: () => buildPath('OobeSettingsScreen'),
  photostreamImageCreate: () => buildPath('PhotostreamImageCreateScreen'),
  photostream: () => buildPath('PhotostreamScreen'),
  querySettings: () => buildPath('QuerySettingsScreen'),
  shareSettings: () => buildPath('ShareSettingsScreen'),
  shutternautCalendar: () => buildPath('ShutternautCalendarScreen'),
  shutternautManage: () => buildPath('ShutternautManageScreen'),
  shutternautReport: () => buildPath('ShutternautReportScreen'),
  socketSettings: () => buildPath('SocketSettingsScreen'),
  testError: () => buildPath('TestErrorScreen'),
  textGallery: () => buildPath('TextGalleryScreen'),
  todayCardGallery: () => buildPath('TodayCardGalleryScreen'),
  todaySettings: () => buildPath('TodaySettingsScreen'),
  logViewer: () => buildPath('LogViewerScreen'),
  oobe: () => buildPath('OobeWelcomeScreen'),
  oobeAccount: (query: OobeAccountQuery) => buildPath('OobeAccountScreen', query),
  oobeServer: (query: OobeServerQuery) => buildPath('OobeServerScreen', query),
  oobeSession: (query: OobeSessionQuery) => buildPath('OobeSessionScreen', query),
  accountRecovery: (query?: AccountFormQuery) => buildPath('AccountRecoveryScreen', query),
  usernameLookup: (query?: AccountFormQuery) => buildPath('UsernameLookupScreen', query),
  /** The recovery key of a new account, which the screen reads from memory (`stashPendingSignIn`) by `pendingSignInID`. */
  recoveryKey: (query: RecoveryKeyQuery) => buildPath('RecoveryKeyScreen', query),
  krakenTalkCreate: (query?: KrakenTalkCreateQuery) => buildPath('KrakenTalkCreateScreen', query),
  krakenTalkActiveCall: (query: KrakenTalkActiveCallQuery) => buildPath('KrakenTalkActiveCallScreen', query),
  krakenTalkReceive: (callID: string, callerUserID: string, callerUsername: string) =>
    buildPath('KrakenTalkReceiveScreen', {callID, callerUserID, callerUsername}),
  performerCreate: (query: PerformerCreateQuery) => buildPath('PerformerCreateScreen', query),
  queryDataSettings: (queryHash: string) => buildPath('QueryDataSettingsScreen', {queryHash}),
  checkpointPreviewSetting: (preview: NonNullable<ScreenParams<'CheckpointPreviewSettingScreen'>>['preview']) =>
    buildPath('CheckpointPreviewSettingScreen', {preview}),
  microKaraokeSong: (songID: number) => buildPath('MicroKaraokeSongScreen', {songID}),
  seamailList: (query?: SeamailListQuery) => buildPath('SeamailListScreen', query),
  scheduleDay: (query?: ScheduleDayQuery) => buildPath('ScheduleDayScreen', query),
  /**
   * The SiteUI web view. It is keyed by `timestamp` (the screen reloads for a new one), which is a path segment ahead of
   * the others, so it is always written: a link without it would read the resource as the timestamp.
   */
  siteUI: (options: SiteUIOptions = {}) => buildPath('SiteUIScreen', {timestamp: new Date().toISOString(), ...options}),
  /**
   * The report form of a piece of content. Its path (`forum/report/:contentID`, `lfg/post/report/:contentID`) takes the
   * content type as the web UI's segment, which can itself hold a slash, so it is written here rather than by
   * `buildPath`, which encodes slashes.
   */
  report: (contentType: ReportContentType, contentID: string | number) =>
    `/${String(getPathStringify('ReportScreen').contentType(contentType))}/report/${encodeURIComponent(String(contentID))}`,
  /** The users list of one relation (`blocks`, `mutes`), whose path is the web UI's. */
  usersList: (mode: 'block' | 'mute') => `/${String(getPathStringify('UsersListScreen').mode(mode))}`,
};
