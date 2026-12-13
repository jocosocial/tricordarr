import {type RouteProp, useNavigation, useRoute} from '@react-navigation/native';
import type {StackNavigationProp} from '@react-navigation/stack';

import type {CommunitySupportReportStatus} from '#src/Enums/CommunitySupport';
import type {FezType} from '#src/Enums/FezType';
import type {QuartermasterCategory} from '#src/Enums/QuartermasterCategory';
import type {ReportContentType} from '#src/Enums/ReportContentType';
import type {UserRoleType} from '#src/Enums/UserRoleType';
import type {DailyReportSectionKey} from '#src/Libraries/DailyReport';
import type {ReportContent} from '#src/Libraries/Moderation/ReportContent';
import type {PerformerType} from '#src/Queries/Performer/PerformerQueries';
import type {UserRelationMode} from '#src/Queries/Users/UserRelationConstants';
import type {TokenStringData} from '#src/Structs/ControllerStructs';
import type {
  NoDrawerParams,
  OnboardingMode,
  Optional,
  ScheduleDayParams,
  WithElevation,
  WithInitialUserIDs,
  WithIntent,
  WithScrollToTopIntent,
} from '#src/Types/RouteParams';

export type CommonStackParamList = {
  UserProfileScreen: {
    userID: string;
  };
  UserSelfProfileScreen: undefined;
  EditUserProfileScreen: Optional<{
    /** Another user's profile to edit, as a moderator. Omitted to edit your own. */
    userID?: string;
  }>;
  UserPrivateNoteScreen: {
    userID: string;
  };
  UserRegCodeScreen: {
    userID: string;
  };
  UsernameProfileScreen: {
    username: string;
  };
  SiteUIScreen: {
    resource?: string;
    id?: string;
    action?: string;
    timestamp?: string;
    moderate?: boolean;
    admin?: boolean;
  };
  MapScreen: {
    deckNumber?: number;
    region?: 'forward' | 'midship' | 'aft';
    // Venue/facility slug from ship.json.
    venue?: string;
    // Stateroom number, e.g. "1234" or a lettered sub-unit like "7000A".
    room?: string;
    // Raw Sched-style location string ("Ocean Bar, Deck 3, Midship"), resolved
    // against the ship index by MapScreen itself.
    location?: string;
  };
  // serverUrl is the server the login form was for; defaults to the active session's. mode is set
  // inside the setup flow.
  AccountRecoveryScreen: {serverUrl?: string; mode?: OnboardingMode} | undefined;
  UsernameLookupScreen: {serverUrl?: string; mode?: OnboardingMode} | undefined;
  RecoveryKeyScreen: {
    recoveryKey: string;
    username: string;
    // The server the account was created on; defaults to the active session's.
    serverUrl?: string;
    // A fresh registration that has not been signed in yet. Acknowledging the key signs it in.
    pendingSignIn?: {token: TokenStringData; siteCookie: string | null; mode?: OnboardingMode};
  };
  ReportScreen: {
    contentType: ReportContentType;
    contentID: string | number;
    // Previewed on the report screen so the reporter can confirm what they are reporting.
    content?: ReportContent;
  };
  ReportHelpScreen: undefined;
  ModeratorHomeScreen: undefined;
  CommunitySupportHomeScreen: undefined;
  CommunitySupportReportsScreen: undefined;
  CommunitySupportReportScreen: {
    reportID: string;
  };
  CommunitySupportReportCreateScreen: undefined;
  CommunitySupportReportStatusScreen: {
    reportID: string;
    /** Status to pre-select in the form. Defaults to the first status other than the current one. */
    status?: CommunitySupportReportStatus;
  };
  CommunitySupportActionLogScreen: undefined;
  ModeratorReportsScreen: {
    closed?: boolean;
  };
  ModeratorLogScreen: undefined;
  ModeratorGuideScreen: undefined;
  ModerateForumPostScreen: {
    id: string;
  };
  ModerateForumThreadScreen: {
    id: string;
  };
  ModerateLfgScreen: {
    id: string;
  };
  ModerateFezPostScreen: {
    id: string;
  };
  ModerateProfileScreen: {
    id: string;
  };
  ModerateChangeUsernameScreen: {
    userID: string;
  };
  ModerateUserScreen: {
    id: string;
  };
  ModeratePhotostreamScreen: {
    id: string;
  };
  ModeratePrivateEventScreen: {
    id: string;
  };
  ModerateQuartermasterScreen: {
    id: string;
  };
  QuartermasterItemScreen: {
    itemID: string;
  };
  QuartermasterCreateScreen: Optional<{
    category?: QuartermasterCategory;
  }>;
  QuartermasterEditScreen: WithIntent<
    {
      itemID: string;
    },
    'moderate'
  >;
  ModerateMicroKaraokeSongsScreen: undefined;
  ModerateMicroKaraokeSongScreen: {
    id: string;
  };
  EasterEggScreen: undefined;
  ForumThreadUserScreen: {
    userID: string;
  };
  ForumPostUserScreen: {
    userID: string;
  };
  EventScreen: {
    eventID: string;
  };
  ShutternautReportScreen: undefined;
  ShutternautCalendarScreen: undefined;
  ShutternautHomeScreen: undefined;
  ShutternautManageScreen: undefined;
  PhotostreamEventScreen: WithScrollToTopIntent<{
    eventID: string;
  }>;
  PhotostreamUserScreen: WithScrollToTopIntent<{
    userID: string;
  }>;
  PersonalEventScreen: {
    eventID: string;
  };
  ForumCategoryScreen: WithScrollToTopIntent<{
    categoryID: string;
  }>;
  ForumThreadSearchScreen: Optional<{
    /** Limits the search to one category. */
    categoryID?: string;
  }>;
  ForumThreadCreateScreen: {
    categoryId: string;
  };
  ForumThreadScreen: WithElevation<{
    forumID: string;
    /**
     * How far the user had read when the thread was opened from a list entry (its `readCount` and `postCount`).
     * A snapshot taken at navigation, because the thread fetch moves the server's read marker. Omitted when the
     * thread did not come from a list; the screen then takes the read state from its own fetch.
     */
    initialReadCount?: number;
    initialPostCount?: number;
    /**
     * Original title from the moderation API. Public `/forum/{id}` masks
     * quarantined threads as "Forum Title is under moderator review".
     */
    titleOverride?: string;
  }>;
  AlertKeywordsScreen: undefined;
  MuteKeywordsScreen: undefined;
  ForumThreadPostScreen: WithElevation<{
    postID: string;
    forumID?: string;
  }>;
  ForumPostEditScreen: WithIntent<
    {
      postID: string;
    },
    'moderate'
  >;
  SeamailListScreen: WithElevation<
    WithScrollToTopIntent<
      NoDrawerParams & {
        onlyNew?: boolean;
      }
    >
  >;
  SeamailSearchScreen: Optional<{
    forUser?: string;
  }>;
  SeamailCreateScreen?: WithElevation<
    WithInitialUserIDs<{
      /** Prefills the seamail subject. */
      initialTitle?: string;
    }>
  >;
  ForumPostMentionScreen: Optional<WithElevation>;
  ForumPostPinnedScreen: {
    forumID: string;
  };
  ConfigServerUrlScreen: undefined;
  NetworkHelpScreen: undefined;
  AccountsHelpScreen: undefined;
  ForumPostHashtagScreen: {
    hashtag: string;
  };
  SeamailChatScreen: WithElevation<{
    fezID: string;
    initialReadCount?: number;
  }>;
  FezChatDetailsScreen: {
    fezID: string;
  };
  SeamailAddParticipantScreen: {
    fezID: string;
  };
  SeamailEditScreen: WithIntent<
    {
      fezID: string;
    },
    'moderate'
  >;
  LfgScreen: {
    fezID: string;
  };
  LfgParticipationScreen: {
    fezID: string;
  };
  LfgAddParticipantScreen: {
    fezID: string;
    fezType: FezType;
  };
  LfgChatScreen: {
    fezID: string;
    initialReadCount?: number;
  };
  LfgEditScreen: WithIntent<
    {
      fezID: string;
    },
    'moderate'
  >;
  LfgSettingsScreen: undefined;
  ForumThreadEditScreen: WithIntent<
    {
      forumID: string;
    },
    'moderate'
  >;
  AppearanceSettingsScreen: undefined;
  ImageSettingsScreen: undefined;
  ShareSettingsScreen: undefined;
  PersonalEventEditScreen: WithIntent<
    {
      fezID: string;
    },
    'moderate'
  >;
  PersonalEventCreateScreen: Optional<
    WithInitialUserIDs<{
      cruiseDay?: number;
    }>
  >;
  LfgCreateScreen: Optional<
    WithInitialUserIDs<{
      cruiseDay?: number;
      title?: string;
      info?: string;
      fezType?: FezType;
      maxCapacity?: number;
    }>
  >;
  UserProfileHelpScreen: undefined;
  UserProfilesHelpScreen: undefined;
  UserProfileSelfHelpScreen: undefined;
  UsersListScreen: {
    mode?: UserRelationMode;
  };
  UserFavoritesScreen: undefined;
  SearchUsersScreen: {
    mode: UserRelationMode;
  };
  UserDirectoryHelpScreen: undefined;
  ForumSettingsScreen: undefined;
  TodaySettingsScreen: undefined;
  ForumHelpScreen: undefined;
  ForumCategoriesHelpScreen: undefined;
  ForumCategoryHelpScreen: undefined;
  ForumThreadHelpScreen: undefined;
  ForumThreadCreateHelpScreen: undefined;
  ForumThreadSearchHelpScreen: undefined;
  ForumPostSearchHelpScreen: undefined;
  ForumPostMentionHelpScreen: undefined;
  KeywordsHelpScreen: undefined;
  ScheduleHelpScreen: undefined;
  ScheduleDayHelpScreen: undefined;
  ScheduleDayPlannerHelpScreen: undefined;
  ScheduleImportHelpScreen: undefined;
  ScheduleOverlapHelpScreen: undefined;
  ForumPostSearchScreen: Optional<{
    /** Limits the search to one category. */
    categoryID?: string;
    /** Limits the search to one thread. */
    forumID?: string;
  }>;
  SeamailHelpScreen: undefined;
  SeamailListHelpScreen: undefined;
  SeamailSearchHelpScreen: undefined;
  SeamailCreateHelpScreen: undefined;
  ChatSettingsScreen: undefined;
  FezChatHelpScreen: undefined;
  FezChatDetailsHelpScreen: undefined;
  SiteUILinkScreen: undefined;
  PerformerScreen: {
    id: string;
    eventID?: string;
  };
  PerformerHelpScreen: undefined;
  SiteUIHelpScreen: undefined;
  DisabledHelpScreen: undefined;
  LfgHelpScreen: undefined;
  LfgListHelpScreen: undefined;
  LfgCreateHelpScreen: undefined;
  LfgParticipationHelpScreen: undefined;
  EventHelpScreen:
    | {
        mode?: 'official' | 'shadow';
      }
    | undefined;
  PersonalEventHelpScreen: undefined;
  MainTimeZoneScreen: undefined;
  TimeZoneHelpScreen: undefined;
  TimeSettingsScreen: undefined;
  PrivateEventChatScreen: {
    fezID: string;
    initialReadCount?: number;
  };
  ScheduleImportScreen: undefined;
  CruiseSettingsScreen: undefined;
  EventSearchScreen: undefined;
  EventLocationScreen: {
    location: string;
    cruiseDay?: number;
  };
  EventAddPerformerScreen: {
    eventID: string;
  };
  EventPerformersManageScreen: {
    eventID: string;
  };
  PerformerCreateScreen: {
    performerType: PerformerType;
    eventID?: string;
  };
  PerformerEditScreen: {
    performerID: string;
    eventID?: string;
  };
  PerformerSelfScreen: undefined;
  EventSettingsScreen: undefined;
  ScheduleDayScreen: ScheduleDayParams & Optional<NoDrawerParams>;
  ScheduleDayPlannerScreen: {
    cruiseDay?: number;
  };
  // Exactly one of eventID (an official or shadow event) and fezID (an LFG or private event) names the item
  // whose overlapping items are shown.
  ScheduleOverlapScreen: {
    eventID?: string;
    fezID?: string;
  };
  PreRegistrationHelpScreen: undefined;
  HelpIndexScreen: undefined;
  MainHelpScreen: undefined;
  AboutTricordarrScreen: undefined;
  AboutTwitarrScreen: undefined;
  PrivacyScreen: undefined;
  ShutternautHelpScreen: undefined;
  ModeratorHelpScreen: undefined;
  BoardgameHelpScreen: undefined;
  PhotostreamHelpScreen: undefined;
  QuartermasterHelpScreen: undefined;
  CommunitySupportHelpScreen: undefined;
  KaraokeHelpScreen: undefined;
  MicroKaraokeHelpScreen: undefined;
  MapHelpScreen: undefined;
  CruiseHelpScreen: undefined;
  DailyThemeHelpScreen: undefined;
  DailyThemesScreen: undefined;
  DailyThemeScreen: {
    cruiseDay: number;
  };
  EasterEggHelpScreen: undefined;
  TodayHelpScreen: undefined;
  LoggingHelpScreen: undefined;
  KrakenTalkCreateScreen?: {
    /** The user to call at once. Omitted to pick one. */
    initialUserID?: string;
  };
  KrakenTalkActiveCallScreen?: {
    callID: string;
  };
  KrakenTalkHelpScreen: undefined;
  AdminScreen: undefined;
  AdminHelpScreen: undefined;
  AnnouncementHelpScreen: undefined;
  RegistrationCodeHelpScreen: undefined;
  AdminAnnouncementsScreen: undefined;
  AdminAnnouncementEditScreen: {
    /** The announcement to edit. Omitted to create one. */
    announcementID?: number;
  };
  AdminDailyThemesScreen: undefined;
  AdminDailyThemeEditScreen: {
    /** The theme to edit. Omitted to create one. */
    themeID?: string;
  };
  AdminServerSettingsScreen: undefined;
  AdminServerSettingsHelpScreen: undefined;
  AdminFeaturesScreen: undefined;
  AdminRollupScreen: undefined;
  AdminTimeZonesScreen: undefined;
  AdminScheduleScreen: undefined;
  AdminScheduleVerifyScreen: undefined;
  AdminScheduleLogScreen: {
    logID: number;
  };
  RegCodeManageScreen: undefined;
  RegCodeStatsScreen: undefined;
  AdminDiscordRegCodeScreen: undefined;
  AdminUserRolesScreen: {
    role?: UserRoleType;
  };
  AdminAccessLevelsScreen: {
    level?: 'moderator' | 'twitarrteam' | 'tho';
  };
  AdminBulkUserScreen: undefined;
  AdminKaraokeScreen: undefined;
  AdminBoardgamesScreen: undefined;
  HuntManageScreen: undefined;
  HuntEditScreen: {
    huntID?: string;
  };
  HuntPuzzleEditScreen: {
    huntID: string;
    puzzleID: string;
  };
  HuntManageHelpScreen: undefined;
  HuntScreen: {
    huntID: string;
  };
  HuntPuzzleScreen: {
    puzzleID: string;
  };
  HuntHelpScreen: undefined;
  EventFeedbackSelectScreen: {
    room?: string;
  };
  EventFeedbackFormScreen: {
    eventUID: string;
  };
  AdminEventFeedbackScreen: undefined;
  AdminEventFeedbackReportsScreen: {
    location?: string;
    userID?: string;
  };
  AdminEventFeedbackStatsScreen: undefined;
  AdminEventFeedbackReportScreen: {
    feedbackID: string;
  };
  AdminDailyReportsScreen: undefined;
  AdminDailyReportScreen: {
    reportID: string;
  };
  AdminDailyReportCreateScreen: undefined;
  AdminDailyReportDetailsEditScreen: {
    reportID: string;
  };
  AdminDailyReportSectionEditScreen: {
    reportID: string;
    section: DailyReportSectionKey;
  };
  AdminDailyReportsHelpScreen: undefined;
  EventFeedbackHelpScreen:
    | {
        mode?: 'admin';
      }
    | undefined;
  NotificationLogScreen: undefined;
  NotificationLogHelpScreen: undefined;
};

export enum CommonStackComponents {
  userProfileScreen = 'UserProfileScreen',
  userSelfProfileScreen = 'UserSelfProfileScreen',
  userProfileEditScreen = 'EditUserProfileScreen',
  userPrivateNoteScreen = 'UserPrivateNoteScreen',
  userRegCodeScreen = 'UserRegCodeScreen',
  usernameProfileScreen = 'UsernameProfileScreen',
  siteUIScreen = 'SiteUIScreen',
  mapScreen = 'MapScreen',
  accountRecoveryScreen = 'AccountRecoveryScreen',
  usernameLookupScreen = 'UsernameLookupScreen',
  recoveryKeyScreen = 'RecoveryKeyScreen',
  reportScreen = 'ReportScreen',
  reportHelpScreen = 'ReportHelpScreen',
  moderatorHomeScreen = 'ModeratorHomeScreen',
  communitySupportHomeScreen = 'CommunitySupportHomeScreen',
  communitySupportReportsScreen = 'CommunitySupportReportsScreen',
  communitySupportReportScreen = 'CommunitySupportReportScreen',
  communitySupportReportCreateScreen = 'CommunitySupportReportCreateScreen',
  communitySupportReportStatusScreen = 'CommunitySupportReportStatusScreen',
  communitySupportActionLogScreen = 'CommunitySupportActionLogScreen',
  moderatorReportsScreen = 'ModeratorReportsScreen',
  moderatorLogScreen = 'ModeratorLogScreen',
  shutternautReportScreen = 'ShutternautReportScreen',
  shutternautCalendarScreen = 'ShutternautCalendarScreen',
  shutternautHomeScreen = 'ShutternautHomeScreen',
  shutternautManageScreen = 'ShutternautManageScreen',
  moderatorGuideScreen = 'ModeratorGuideScreen',
  moderateForumPostScreen = 'ModerateForumPostScreen',
  moderateForumThreadScreen = 'ModerateForumThreadScreen',
  moderateLfgScreen = 'ModerateLfgScreen',
  moderateFezPostScreen = 'ModerateFezPostScreen',
  moderateProfileScreen = 'ModerateProfileScreen',
  moderateChangeUsernameScreen = 'ModerateChangeUsernameScreen',
  moderateUserScreen = 'ModerateUserScreen',
  moderatePhotostreamScreen = 'ModeratePhotostreamScreen',
  moderatePrivateEventScreen = 'ModeratePrivateEventScreen',
  moderateQuartermasterScreen = 'ModerateQuartermasterScreen',
  quartermasterItemScreen = 'QuartermasterItemScreen',
  quartermasterCreateScreen = 'QuartermasterCreateScreen',
  quartermasterEditScreen = 'QuartermasterEditScreen',
  moderateMicroKaraokeSongsScreen = 'ModerateMicroKaraokeSongsScreen',
  moderateMicroKaraokeSongScreen = 'ModerateMicroKaraokeSongScreen',
  easterEggScreen = 'EasterEggScreen',
  forumThreadUserScreen = 'ForumThreadUserScreen',
  forumPostUserScreen = 'ForumPostUserScreen',
  eventScreen = 'EventScreen',
  photostreamEventScreen = 'PhotostreamEventScreen',
  photostreamUserScreen = 'PhotostreamUserScreen',
  forumCategoryScreen = 'ForumCategoryScreen',
  forumThreadSearchScreen = 'ForumThreadSearchScreen',
  forumThreadCreateScreen = 'ForumThreadCreateScreen',
  forumThreadScreen = 'ForumThreadScreen',
  alertKeywords = 'AlertKeywordsScreen',
  muteKeywords = 'MuteKeywordsScreen',
  forumThreadPostScreen = 'ForumThreadPostScreen',
  forumPostEditScreen = 'ForumPostEditScreen',
  seamailListScreen = 'SeamailListScreen',
  seamailSearchScreen = 'SeamailSearchScreen',
  seamailCreateScreen = 'SeamailCreateScreen',
  forumPostMentionScreen = 'ForumPostMentionScreen',
  forumPostPinnedScreen = 'ForumPostPinnedScreen',
  configServerUrl = 'ConfigServerUrlScreen',
  networkHelpScreen = 'NetworkHelpScreen',
  accountsHelpScreen = 'AccountsHelpScreen',
  forumPostHashtagScreen = 'ForumPostHashtagScreen',
  seamailChatScreen = 'SeamailChatScreen',
  fezChatDetailsScreen = 'FezChatDetailsScreen',
  seamailAddParticipantScreen = 'SeamailAddParticipantScreen',
  seamailEditScreen = 'SeamailEditScreen',
  lfgCreateScreen = 'LfgCreateScreen',
  lfgScreen = 'LfgScreen',
  lfgParticipationScreen = 'LfgParticipationScreen',
  lfgAddParticipantScreen = 'LfgAddParticipantScreen',
  lfgChatScreen = 'LfgChatScreen',
  lfgEditScreen = 'LfgEditScreen',
  lfgSettingsScreen = 'LfgSettingsScreen',
  forumThreadEditScreen = 'ForumThreadEditScreen',
  appearanceSettingsScreen = 'AppearanceSettingsScreen',
  imageSettingsScreen = 'ImageSettingsScreen',
  shareSettingsScreen = 'ShareSettingsScreen',
  personalEventScreen = 'PersonalEventScreen',
  personalEventEditScreen = 'PersonalEventEditScreen',
  personalEventCreateScreen = 'PersonalEventCreateScreen',
  userProfileHelpScreen = 'UserProfileHelpScreen',
  userProfilesHelpScreen = 'UserProfilesHelpScreen',
  userProfileSelfHelpScreen = 'UserProfileSelfHelpScreen',
  usersList = 'UsersListScreen',
  userFavoritesScreen = 'UserFavoritesScreen',
  searchUsers = 'SearchUsersScreen',
  userDirectoryHelpScreen = 'UserDirectoryHelpScreen',
  forumSettingsScreen = 'ForumSettingsScreen',
  todaySettingsScreen = 'TodaySettingsScreen',
  forumHelpScreen = 'ForumHelpScreen',
  forumCategoriesHelpScreen = 'ForumCategoriesHelpScreen',
  forumCategoryHelpScreen = 'ForumCategoryHelpScreen',
  forumThreadHelpScreen = 'ForumThreadHelpScreen',
  forumThreadCreateHelpScreen = 'ForumThreadCreateHelpScreen',
  forumThreadSearchHelpScreen = 'ForumThreadSearchHelpScreen',
  forumPostSearchHelpScreen = 'ForumPostSearchHelpScreen',
  forumPostMentionHelpScreen = 'ForumPostMentionHelpScreen',
  keywordsHelpScreen = 'KeywordsHelpScreen',
  scheduleHelpScreen = 'ScheduleHelpScreen',
  scheduleDayHelpScreen = 'ScheduleDayHelpScreen',
  scheduleDayPlannerHelpScreen = 'ScheduleDayPlannerHelpScreen',
  scheduleImportHelpScreen = 'ScheduleImportHelpScreen',
  scheduleOverlapHelpScreen = 'ScheduleOverlapHelpScreen',
  forumPostSearchScreen = 'ForumPostSearchScreen',
  seamailHelpScreen = 'SeamailHelpScreen',
  seamailListHelpScreen = 'SeamailListHelpScreen',
  seamailSearchHelpScreen = 'SeamailSearchHelpScreen',
  seamailCreateHelpScreen = 'SeamailCreateHelpScreen',
  chatSettingsScreen = 'ChatSettingsScreen',
  fezChatHelpScreen = 'FezChatHelpScreen',
  fezChatDetailsHelpScreen = 'FezChatDetailsHelpScreen',
  siteUILinkScreen = 'SiteUILinkScreen',
  performerScreen = 'PerformerScreen',
  performerHelpScreen = 'PerformerHelpScreen',
  siteUIHelpScreen = 'SiteUIHelpScreen',
  disabledHelpScreen = 'DisabledHelpScreen',
  lfgHelpScreen = 'LfgHelpScreen',
  lfgListHelpScreen = 'LfgListHelpScreen',
  lfgCreateHelpScreen = 'LfgCreateHelpScreen',
  lfgParticipationHelpScreen = 'LfgParticipationHelpScreen',
  eventHelpScreen = 'EventHelpScreen',
  personalEventHelpScreen = 'PersonalEventHelpScreen',
  mainTimeZoneScreen = 'MainTimeZoneScreen',
  timeZoneHelpScreen = 'TimeZoneHelpScreen',
  timeSettingsScreen = 'TimeSettingsScreen',
  privateEventChatScreen = 'PrivateEventChatScreen',
  scheduleImportScreen = 'ScheduleImportScreen',
  cruiseSettingsScreen = 'CruiseSettingsScreen',
  eventSearchScreen = 'EventSearchScreen',
  eventLocationScreen = 'EventLocationScreen',
  eventAddPerformerScreen = 'EventAddPerformerScreen',
  performerCreateScreen = 'PerformerCreateScreen',
  performerEditScreen = 'PerformerEditScreen',
  performerSelfScreen = 'PerformerSelfScreen',
  eventPerformersManageScreen = 'EventPerformersManageScreen',
  eventSettingsScreen = 'EventSettingsScreen',
  scheduleDayScreen = 'ScheduleDayScreen',
  scheduleDayPlannerScreen = 'ScheduleDayPlannerScreen',
  scheduleOverlapScreen = 'ScheduleOverlapScreen',
  preRegistrationHelpScreen = 'PreRegistrationHelpScreen',
  helpIndexScreen = 'HelpIndexScreen',
  mainHelpScreen = 'MainHelpScreen',
  aboutTricordarrScreen = 'AboutTricordarrScreen',
  aboutTwitarrScreen = 'AboutTwitarrScreen',
  privacyScreen = 'PrivacyScreen',
  shutternautHelpScreen = 'ShutternautHelpScreen',
  moderatorHelpScreen = 'ModeratorHelpScreen',
  boardgameHelpScreen = 'BoardgameHelpScreen',
  photostreamHelpScreen = 'PhotostreamHelpScreen',
  quartermasterHelpScreen = 'QuartermasterHelpScreen',
  communitySupportHelpScreen = 'CommunitySupportHelpScreen',
  karaokeHelpScreen = 'KaraokeHelpScreen',
  microKaraokeHelpScreen = 'MicroKaraokeHelpScreen',
  mapHelpScreen = 'MapHelpScreen',
  cruiseHelpScreen = 'CruiseHelpScreen',
  dailyThemeHelpScreen = 'DailyThemeHelpScreen',
  dailyThemesScreen = 'DailyThemesScreen',
  dailyThemeScreen = 'DailyThemeScreen',
  easterEggHelpScreen = 'EasterEggHelpScreen',
  todayHelpScreen = 'TodayHelpScreen',
  loggingHelpScreen = 'LoggingHelpScreen',
  krakenTalkCreateScreen = 'KrakenTalkCreateScreen',
  krakenTalkActiveCallScreen = 'KrakenTalkActiveCallScreen',
  krakenTalkHelpScreen = 'KrakenTalkHelpScreen',
  adminScreen = 'AdminScreen',
  adminHelpScreen = 'AdminHelpScreen',
  announcementHelpScreen = 'AnnouncementHelpScreen',
  registrationCodeHelpScreen = 'RegistrationCodeHelpScreen',
  adminServerSettingsHelpScreen = 'AdminServerSettingsHelpScreen',
  adminAnnouncementsScreen = 'AdminAnnouncementsScreen',
  adminAnnouncementEditScreen = 'AdminAnnouncementEditScreen',
  adminDailyThemesScreen = 'AdminDailyThemesScreen',
  adminDailyThemeEditScreen = 'AdminDailyThemeEditScreen',
  adminServerSettingsScreen = 'AdminServerSettingsScreen',
  adminFeaturesScreen = 'AdminFeaturesScreen',
  adminRollupScreen = 'AdminRollupScreen',
  adminTimeZonesScreen = 'AdminTimeZonesScreen',
  adminScheduleScreen = 'AdminScheduleScreen',
  adminScheduleVerifyScreen = 'AdminScheduleVerifyScreen',
  adminScheduleLogScreen = 'AdminScheduleLogScreen',
  regCodeManageScreen = 'RegCodeManageScreen',
  regCodeStatsScreen = 'RegCodeStatsScreen',
  adminDiscordRegCodeScreen = 'AdminDiscordRegCodeScreen',
  adminUserRolesScreen = 'AdminUserRolesScreen',
  adminAccessLevelsScreen = 'AdminAccessLevelsScreen',
  adminBulkUserScreen = 'AdminBulkUserScreen',
  adminKaraokeScreen = 'AdminKaraokeScreen',
  adminBoardgamesScreen = 'AdminBoardgamesScreen',
  huntManageScreen = 'HuntManageScreen',
  huntEditScreen = 'HuntEditScreen',
  huntPuzzleEditScreen = 'HuntPuzzleEditScreen',
  huntManageHelpScreen = 'HuntManageHelpScreen',
  huntScreen = 'HuntScreen',
  huntPuzzleScreen = 'HuntPuzzleScreen',
  huntHelpScreen = 'HuntHelpScreen',
  eventFeedbackSelectScreen = 'EventFeedbackSelectScreen',
  eventFeedbackFormScreen = 'EventFeedbackFormScreen',
  adminEventFeedbackScreen = 'AdminEventFeedbackScreen',
  adminEventFeedbackReportsScreen = 'AdminEventFeedbackReportsScreen',
  adminEventFeedbackStatsScreen = 'AdminEventFeedbackStatsScreen',
  adminEventFeedbackReportScreen = 'AdminEventFeedbackReportScreen',
  adminDailyReportsScreen = 'AdminDailyReportsScreen',
  adminDailyReportScreen = 'AdminDailyReportScreen',
  adminDailyReportCreateScreen = 'AdminDailyReportCreateScreen',
  adminDailyReportDetailsEditScreen = 'AdminDailyReportDetailsEditScreen',
  adminDailyReportSectionEditScreen = 'AdminDailyReportSectionEditScreen',
  adminDailyReportsHelpScreen = 'AdminDailyReportsHelpScreen',
  eventFeedbackHelpScreen = 'EventFeedbackHelpScreen',
  notificationLogScreen = 'NotificationLogScreen',
  notificationLogHelpScreen = 'NotificationLogHelpScreen',
}

/**
 * Helper type for help screens. Needed for proper typing when calling commonNavigation.push().
 */
export type HelpScreenComponents =
  | CommonStackComponents.preRegistrationHelpScreen
  | CommonStackComponents.moderatorHelpScreen
  | CommonStackComponents.scheduleHelpScreen
  | CommonStackComponents.scheduleDayHelpScreen
  | CommonStackComponents.scheduleDayPlannerHelpScreen
  | CommonStackComponents.scheduleImportHelpScreen
  | CommonStackComponents.scheduleOverlapHelpScreen
  | CommonStackComponents.userDirectoryHelpScreen
  | CommonStackComponents.forumHelpScreen
  | CommonStackComponents.forumCategoriesHelpScreen
  | CommonStackComponents.forumCategoryHelpScreen
  | CommonStackComponents.forumThreadHelpScreen
  | CommonStackComponents.forumThreadCreateHelpScreen
  | CommonStackComponents.forumThreadSearchHelpScreen
  | CommonStackComponents.forumPostSearchHelpScreen
  | CommonStackComponents.forumPostMentionHelpScreen
  | CommonStackComponents.keywordsHelpScreen
  | CommonStackComponents.seamailHelpScreen
  | CommonStackComponents.seamailListHelpScreen
  | CommonStackComponents.seamailSearchHelpScreen
  | CommonStackComponents.seamailCreateHelpScreen
  | CommonStackComponents.fezChatHelpScreen
  | CommonStackComponents.fezChatDetailsHelpScreen
  | CommonStackComponents.performerHelpScreen
  | CommonStackComponents.siteUIHelpScreen
  | CommonStackComponents.disabledHelpScreen
  | CommonStackComponents.lfgHelpScreen
  | CommonStackComponents.lfgListHelpScreen
  | CommonStackComponents.lfgCreateHelpScreen
  | CommonStackComponents.lfgParticipationHelpScreen
  | CommonStackComponents.eventHelpScreen
  | CommonStackComponents.personalEventHelpScreen
  | CommonStackComponents.timeZoneHelpScreen
  | CommonStackComponents.helpIndexScreen
  | CommonStackComponents.mainHelpScreen
  | CommonStackComponents.aboutTricordarrScreen
  | CommonStackComponents.aboutTwitarrScreen
  | CommonStackComponents.shutternautHelpScreen
  | CommonStackComponents.boardgameHelpScreen
  | CommonStackComponents.photostreamHelpScreen
  | CommonStackComponents.quartermasterHelpScreen
  | CommonStackComponents.communitySupportHelpScreen
  | CommonStackComponents.karaokeHelpScreen
  | CommonStackComponents.microKaraokeHelpScreen
  | CommonStackComponents.userProfileHelpScreen
  | CommonStackComponents.userProfilesHelpScreen
  | CommonStackComponents.userProfileSelfHelpScreen
  | CommonStackComponents.mapHelpScreen
  | CommonStackComponents.cruiseHelpScreen
  | CommonStackComponents.dailyThemeHelpScreen
  | CommonStackComponents.easterEggHelpScreen
  | CommonStackComponents.todayHelpScreen
  | CommonStackComponents.krakenTalkHelpScreen
  | CommonStackComponents.reportHelpScreen
  | CommonStackComponents.moderatorGuideScreen
  | CommonStackComponents.adminHelpScreen
  | CommonStackComponents.announcementHelpScreen
  | CommonStackComponents.registrationCodeHelpScreen
  | CommonStackComponents.adminServerSettingsHelpScreen
  | CommonStackComponents.huntManageHelpScreen
  | CommonStackComponents.huntHelpScreen
  | CommonStackComponents.eventFeedbackHelpScreen
  | CommonStackComponents.adminDailyReportsHelpScreen
  | CommonStackComponents.loggingHelpScreen
  | CommonStackComponents.notificationLogHelpScreen;

export const useCommonStack = () => useNavigation<StackNavigationProp<CommonStackParamList>>();

export const useCommonRoute = () => useRoute<RouteProp<CommonStackParamList>>();
