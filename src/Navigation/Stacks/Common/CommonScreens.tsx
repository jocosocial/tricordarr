import type {RouteProp} from '@react-navigation/native';
import React from 'react';

import {FezType} from '#src/Enums/FezType';
import {FezTypeHelpers} from '#src/Helpers/Enums/FezTypeHelpers';
import {CommonStackComponents, type CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {withoutForeignDestinationRoots} from '#src/Navigation/Stacks/Destination/DestinationScreens';
import {
  USER_RELATION_SCREEN_TITLES,
  USER_RELATION_SEARCH_SCREEN_TITLES,
} from '#src/Queries/Users/UserRelationConstants';
import {AdminAccessLevelsScreen} from '#src/Screens/Admin/AdminAccessLevelsScreen';
import {AdminAnnouncementEditScreen} from '#src/Screens/Admin/AdminAnnouncementEditScreen';
import {AdminAnnouncementsScreen} from '#src/Screens/Admin/AdminAnnouncementsScreen';
import {AdminAuditLogHelpScreen} from '#src/Screens/Admin/AdminAuditLogHelpScreen';
import {AdminAuditLogScreen} from '#src/Screens/Admin/AdminAuditLogScreen';
import {AdminBoardgamesScreen} from '#src/Screens/Admin/AdminBoardgamesScreen';
import {AdminBulkUserScreen} from '#src/Screens/Admin/AdminBulkUserScreen';
import {AdminClientAppEditScreen} from '#src/Screens/Admin/AdminClientAppEditScreen';
import {AdminClientAppsHelpScreen} from '#src/Screens/Admin/AdminClientAppsHelpScreen';
import {AdminClientAppsScreen} from '#src/Screens/Admin/AdminClientAppsScreen';
import {AdminDailyReportCreateScreen} from '#src/Screens/Admin/AdminDailyReportCreateScreen';
import {AdminDailyReportDetailsEditScreen} from '#src/Screens/Admin/AdminDailyReportDetailsEditScreen';
import {AdminDailyReportScreen} from '#src/Screens/Admin/AdminDailyReportScreen';
import {AdminDailyReportSectionEditScreen} from '#src/Screens/Admin/AdminDailyReportSectionEditScreen';
import {AdminDailyReportsHelpScreen} from '#src/Screens/Admin/AdminDailyReportsHelpScreen';
import {AdminDailyReportsScreen} from '#src/Screens/Admin/AdminDailyReportsScreen';
import {AdminDailyThemeEditScreen} from '#src/Screens/Admin/AdminDailyThemeEditScreen';
import {AdminDailyThemeScheduleScreen} from '#src/Screens/Admin/AdminDailyThemeScheduleScreen';
import {AdminDiscordRegCodeScreen} from '#src/Screens/Admin/AdminDiscordRegCodeScreen';
import {AdminEventFeedbackReportScreen} from '#src/Screens/Admin/AdminEventFeedbackReportScreen';
import {AdminEventFeedbackReportsScreen} from '#src/Screens/Admin/AdminEventFeedbackReportsScreen';
import {AdminEventFeedbackScreen} from '#src/Screens/Admin/AdminEventFeedbackScreen';
import {AdminEventFeedbackStatsScreen} from '#src/Screens/Admin/AdminEventFeedbackStatsScreen';
import {AdminFeaturesScreen} from '#src/Screens/Admin/AdminFeaturesScreen';
import {AdminHelpScreen} from '#src/Screens/Admin/AdminHelpScreen';
import {AdminKaraokeScreen} from '#src/Screens/Admin/AdminKaraokeScreen';
import {AdminLocationEditScreen} from '#src/Screens/Admin/AdminLocationEditScreen';
import {AdminLocationsHelpScreen} from '#src/Screens/Admin/AdminLocationsHelpScreen';
import {AdminLocationsSchedScreen} from '#src/Screens/Admin/AdminLocationsSchedScreen';
import {AdminLocationsSchedVerifyScreen} from '#src/Screens/Admin/AdminLocationsSchedVerifyScreen';
import {AdminLocationsScreen} from '#src/Screens/Admin/AdminLocationsScreen';
import {AdminPerformerBulkScreen} from '#src/Screens/Admin/AdminPerformerBulkScreen';
import {AdminPerformerBulkVerifyScreen} from '#src/Screens/Admin/AdminPerformerBulkVerifyScreen';
import {AdminPerformerLinkScreen} from '#src/Screens/Admin/AdminPerformerLinkScreen';
import {AdminPerformersHelpScreen} from '#src/Screens/Admin/AdminPerformersHelpScreen';
import {AdminPerformersScreen} from '#src/Screens/Admin/AdminPerformersScreen';
import {AdminRollupScreen} from '#src/Screens/Admin/AdminRollupScreen';
import {AdminScheduleHelpScreen} from '#src/Screens/Admin/AdminScheduleHelpScreen';
import {AdminScheduleLogListScreen} from '#src/Screens/Admin/AdminScheduleLogListScreen';
import {AdminScheduleLogScreen} from '#src/Screens/Admin/AdminScheduleLogScreen';
import {AdminScheduleManageScreen} from '#src/Screens/Admin/AdminScheduleManageScreen';
import {AdminScheduleScreen} from '#src/Screens/Admin/AdminScheduleScreen';
import {AdminScheduleVerifyScreen} from '#src/Screens/Admin/AdminScheduleVerifyScreen';
import {AdminScreen} from '#src/Screens/Admin/AdminScreen';
import {AdminServerSettingsHelpScreen} from '#src/Screens/Admin/AdminServerSettingsHelpScreen';
import {AdminServerSettingsScreen} from '#src/Screens/Admin/AdminServerSettingsScreen';
import {AdminTimeZonesScreen} from '#src/Screens/Admin/AdminTimeZonesScreen';
import {AdminUserRolesScreen} from '#src/Screens/Admin/AdminUserRolesScreen';
import {AnnouncementHelpScreen} from '#src/Screens/Admin/AnnouncementHelpScreen';
import {EventFeedbackHelpScreen} from '#src/Screens/Admin/EventFeedbackHelpScreen';
import {RegistrationCodeHelpScreen} from '#src/Screens/Admin/RegistrationCodeHelpScreen';
import {BoardgameCreateLfgScreen} from '#src/Screens/Boardgames/BoardgameCreateLfgScreen';
import {BoardgameExpansionsScreen} from '#src/Screens/Boardgames/BoardgameExpansionsScreen';
import {BoardgameHelpScreen} from '#src/Screens/Boardgames/BoardgameHelpScreen';
import {BoardgameListScreen} from '#src/Screens/Boardgames/BoardgameListScreen';
import {BoardgameRecommendScreen} from '#src/Screens/Boardgames/BoardgameRecommendScreen';
import {BoardgameScreen} from '#src/Screens/Boardgames/BoardgameScreen';
import {BoardgameSearchScreen} from '#src/Screens/Boardgames/BoardgameSearchScreen';
import {CommunitySupportActionLogScreen} from '#src/Screens/CommunitySupport/CommunitySupportActionLogScreen';
import {CommunitySupportHelpScreen} from '#src/Screens/CommunitySupport/CommunitySupportHelpScreen';
import {CommunitySupportHomeScreen} from '#src/Screens/CommunitySupport/CommunitySupportHomeScreen';
import {CommunitySupportReportCreateScreen} from '#src/Screens/CommunitySupport/CommunitySupportReportCreateScreen';
import {CommunitySupportReportScreen} from '#src/Screens/CommunitySupport/CommunitySupportReportScreen';
import {CommunitySupportReportsScreen} from '#src/Screens/CommunitySupport/CommunitySupportReportsScreen';
import {CommunitySupportReportStatusScreen} from '#src/Screens/CommunitySupport/CommunitySupportReportStatusScreen';
import {DisabledHelpScreen} from '#src/Screens/Disabled/DisabledHelpScreen';
import {PreRegistrationHelpScreen} from '#src/Screens/Disabled/PreRegistrationHelpScreen';
import {EventAddPerformerScreen} from '#src/Screens/Event/EventAddPerformerScreen';
import {EventLocationScreen} from '#src/Screens/Event/EventLocationScreen';
import {EventPerformersManageScreen} from '#src/Screens/Event/EventPerformersManageScreen';
import {EventScreen} from '#src/Screens/Event/EventScreen';
import {EventSearchScreen} from '#src/Screens/Event/EventSearchScreen';
import {EventSettingsScreen} from '#src/Screens/Event/EventSettingsScreen';
import {ShutternautCalendarScreen} from '#src/Screens/Event/ShutternautCalendarScreen';
import {ShutternautReportScreen} from '#src/Screens/Event/ShutternautReportScreen';
import {EventFeedbackFormScreen} from '#src/Screens/EventFeedback/EventFeedbackFormScreen';
import {EventFeedbackSelectScreen} from '#src/Screens/EventFeedback/EventFeedbackSelectScreen';
import {FezChatDetailsHelpScreen} from '#src/Screens/Fez/FezChatDetailsHelpScreen';
import {FezChatDetailsScreen} from '#src/Screens/Fez/FezChatDetailsScreen';
import {FezChatHelpScreen} from '#src/Screens/Fez/FezChatHelpScreen';
import {FezChatScreen} from '#src/Screens/Fez/FezChatScreen';
import {ForumCategoriesHelpScreen} from '#src/Screens/Forum/ForumCategoriesHelpScreen';
import {ForumCategoryHelpScreen} from '#src/Screens/Forum/ForumCategoryHelpScreen';
import {ForumCategoryScreen} from '#src/Screens/Forum/ForumCategoryScreen';
import {ForumHelpScreen} from '#src/Screens/Forum/ForumHelpScreen';
import {ForumPostMentionHelpScreen} from '#src/Screens/Forum/ForumPostMentionHelpScreen';
import {ForumPostSearchHelpScreen} from '#src/Screens/Forum/ForumPostSearchHelpScreen';
import {ForumThreadCreateHelpScreen} from '#src/Screens/Forum/ForumThreadCreateHelpScreen';
import {ForumThreadHelpScreen} from '#src/Screens/Forum/ForumThreadHelpScreen';
import {ForumThreadSearchHelpScreen} from '#src/Screens/Forum/ForumThreadSearchHelpScreen';
import {KeywordsHelpScreen} from '#src/Screens/Forum/KeywordsHelpScreen';
import {ForumPostEditScreen} from '#src/Screens/Forum/Post/ForumPostEditScreen';
import {ForumPostHashtagScreen} from '#src/Screens/Forum/Post/ForumPostHashtagScreen';
import {ForumPostMentionScreen} from '#src/Screens/Forum/Post/ForumPostMentionScreen';
import {ForumPostPinnedScreen} from '#src/Screens/Forum/Post/ForumPostPinnedScreen';
import {ForumPostSearchScreen} from '#src/Screens/Forum/Post/ForumPostSearchScreen';
import {ForumPostUserScreen} from '#src/Screens/Forum/Post/ForumPostUserScreen';
import {ForumThreadCreateScreen} from '#src/Screens/Forum/Thread/ForumThreadCreateScreen';
import {ForumThreadEditScreen} from '#src/Screens/Forum/Thread/ForumThreadEditScreen';
import {ForumThreadPostScreen} from '#src/Screens/Forum/Thread/ForumThreadPostScreen';
import {ForumThreadScreen} from '#src/Screens/Forum/Thread/ForumThreadScreen';
import {ForumThreadSearchScreen} from '#src/Screens/Forum/Thread/ForumThreadSearchScreen';
import {ForumThreadUserScreen} from '#src/Screens/Forum/Thread/ForumThreadUserScreen';
import {HelpManualScreen} from '#src/Screens/Help/HelpManualScreen';
import {ModeratorHelpScreen} from '#src/Screens/Help/ModeratorHelpScreen';
import {ShutternautHelpScreen} from '#src/Screens/Help/ShutternautHelpScreen';
import {HuntEditScreen} from '#src/Screens/Hunts/HuntEditScreen';
import {HuntHelpScreen} from '#src/Screens/Hunts/HuntHelpScreen';
import {HuntListScreen} from '#src/Screens/Hunts/HuntListScreen';
import {HuntManageHelpScreen} from '#src/Screens/Hunts/HuntManageHelpScreen';
import {HuntManageScreen} from '#src/Screens/Hunts/HuntManageScreen';
import {HuntPuzzleEditScreen} from '#src/Screens/Hunts/HuntPuzzleEditScreen';
import {HuntPuzzleScreen} from '#src/Screens/Hunts/HuntPuzzleScreen';
import {HuntScreen} from '#src/Screens/Hunts/HuntScreen';
import {KaraokeFavoritesListScreen} from '#src/Screens/Karaoke/KaraokeFavoritesListScreen';
import {KaraokeHelpScreen} from '#src/Screens/Karaoke/KaraokeHelpScreen';
import {KaraokeLogPerformanceScreen} from '#src/Screens/Karaoke/KaraokeLogPerformanceScreen';
import {KaraokePerformanceListScreen} from '#src/Screens/Karaoke/KaraokePerformanceListScreen';
import {KaraokeSearchScreen} from '#src/Screens/Karaoke/KaraokeSearchScreen';
import {KrakenTalkActiveCallScreen} from '#src/Screens/KrakenTalk/KrakenTalkActiveCallScreen';
import {KrakenTalkCreateScreen} from '#src/Screens/KrakenTalk/KrakenTalkCreateScreen';
import {KrakenTalkHelpScreen} from '#src/Screens/KrakenTalk/KrakenTalkHelpScreen';
import {KrakenTalkReceiveScreen} from '#src/Screens/KrakenTalk/KrakenTalkReceiveScreen';
import {LfgAddParticipantScreen} from '#src/Screens/LFG/LfgAddParticipantScreen';
import {LfgCreateHelpScreen} from '#src/Screens/LFG/LfgCreateHelpScreen';
import {LfgCreateScreen} from '#src/Screens/LFG/LfgCreateScreen';
import {LfgEditScreen} from '#src/Screens/LFG/LfgEditScreen';
import {LfgHelpScreen} from '#src/Screens/LFG/LfgHelpScreen';
import {LfgListHelpScreen} from '#src/Screens/LFG/LfgListHelpScreen';
import {LfgParticipationHelpScreen} from '#src/Screens/LFG/LfgParticipationHelpScreen';
import {LfgParticipationScreen} from '#src/Screens/LFG/LfgParticipationScreen';
import {LfgScreen} from '#src/Screens/LFG/LfgScreen';
import {LfgSettingsScreen} from '#src/Screens/LFG/LfgSettingsScreen';
import {AboutTricordarrScreen} from '#src/Screens/Main/AboutTricordarrScreen';
import {AboutTwitarrScreen} from '#src/Screens/Main/AboutTwitarrScreen';
import {CruiseHelpScreen} from '#src/Screens/Main/CruiseHelpScreen';
import {DailyThemeHelpScreen} from '#src/Screens/Main/DailyThemeHelpScreen';
import {DailyThemeScreen} from '#src/Screens/Main/DailyThemeScreen';
import {DailyThemesScreen} from '#src/Screens/Main/DailyThemesScreen';
import {DiningMenuScreen} from '#src/Screens/Main/DiningMenuScreen';
import {DiningMenusScreen} from '#src/Screens/Main/DiningMenusScreen';
import {DiningVenueScreen} from '#src/Screens/Main/DiningVenueScreen';
import {EasterEggHelpScreen} from '#src/Screens/Main/EasterEggHelpScreen';
import {EasterEggScreen} from '#src/Screens/Main/EasterEggScreen';
import {FaqScreen} from '#src/Screens/Main/FaqScreen';
import {MainConductScreen} from '#src/Screens/Main/MainConductScreen';
import {MainHelpScreen} from '#src/Screens/Main/MainHelpScreen';
import {MainTimeZoneScreen} from '#src/Screens/Main/MainTimeZoneScreen';
import {MapHelpScreen} from '#src/Screens/Main/MapHelpScreen';
import {MapScreen} from '#src/Screens/Main/MapScreen';
import {PrivacyScreen} from '#src/Screens/Main/PrivacyScreen';
import {TimeZoneHelpScreen} from '#src/Screens/Main/TimeZoneHelpScreen';
import {TodayHelpScreen} from '#src/Screens/Main/TodayHelpScreen';
import {MicroKaraokeHelpScreen} from '#src/Screens/MicroKaraoke/MicroKaraokeHelpScreen';
import {MicroKaraokeListScreen} from '#src/Screens/MicroKaraoke/MicroKaraokeListScreen';
import {MicroKaraokeSongScreen} from '#src/Screens/MicroKaraoke/MicroKaraokeSongScreen';
import {ModerateChangeUsernameScreen} from '#src/Screens/Moderation/Content/ModerateChangeUsernameScreen';
import {ModerateFezPostScreen} from '#src/Screens/Moderation/Content/ModerateFezPostScreen';
import {ModerateForumPostScreen} from '#src/Screens/Moderation/Content/ModerateForumPostScreen';
import {ModerateForumThreadScreen} from '#src/Screens/Moderation/Content/ModerateForumThreadScreen';
import {ModerateLfgScreen} from '#src/Screens/Moderation/Content/ModerateLfgScreen';
import {ModerateMicroKaraokeSongScreen} from '#src/Screens/Moderation/Content/ModerateMicroKaraokeSongScreen';
import {ModerateMicroKaraokeSongsScreen} from '#src/Screens/Moderation/Content/ModerateMicroKaraokeSongsScreen';
import {ModeratePhotostreamScreen} from '#src/Screens/Moderation/Content/ModeratePhotostreamScreen';
import {ModeratePrivateEventScreen} from '#src/Screens/Moderation/Content/ModeratePrivateEventScreen';
import {ModerateProfileScreen} from '#src/Screens/Moderation/Content/ModerateProfileScreen';
import {ModerateQuartermasterScreen} from '#src/Screens/Moderation/Content/ModerateQuartermasterScreen';
import {ModerateUserScreen} from '#src/Screens/Moderation/Content/ModerateUserScreen';
import {ModeratorGuideScreen} from '#src/Screens/Moderation/ModeratorGuideScreen';
import {ModeratorHomeScreen} from '#src/Screens/Moderation/ModeratorHomeScreen';
import {ModeratorLogScreen} from '#src/Screens/Moderation/ModeratorLogScreen';
import {ModeratorReportsScreen} from '#src/Screens/Moderation/ModeratorReportsScreen';
import {ReportHelpScreen} from '#src/Screens/Moderation/ReportHelpScreen';
import {ReportScreen} from '#src/Screens/Moderation/ReportScreen';
import {PerformerCreateScreen} from '#src/Screens/Performer/PerformerCreateScreen';
import {PerformerEditScreen} from '#src/Screens/Performer/PerformerEditScreen';
import {PerformerHelpScreen} from '#src/Screens/Performer/PerformerHelpScreen';
import {PerformerListScreen} from '#src/Screens/Performer/PerformerListScreen';
import {PerformerScreen} from '#src/Screens/Performer/PerformerScreen';
import {PerformerSearchScreen} from '#src/Screens/Performer/PerformerSearchScreen';
import {PerformerSelfScreen} from '#src/Screens/Performer/PerformerSelfScreen';
import {PersonalEventCreateScreen} from '#src/Screens/PersonalEvent/PersonalEventCreateScreen';
import {PersonalEventEditScreen} from '#src/Screens/PersonalEvent/PersonalEventEditScreen';
import {PersonalEventScreen} from '#src/Screens/PersonalEvent/PersonalEventScreen';
import {PhotostreamEventScreen} from '#src/Screens/Photostream/PhotostreamEventScreen';
import {PhotostreamHelpScreen} from '#src/Screens/Photostream/PhotostreamHelpScreen';
import {PhotostreamImageCreateScreen} from '#src/Screens/Photostream/PhotostreamImageCreateScreen';
import {PhotostreamScreen} from '#src/Screens/Photostream/PhotostreamScreen';
import {PhotostreamUserScreen} from '#src/Screens/Photostream/PhotostreamUserScreen';
import {QuartermasterCreateScreen} from '#src/Screens/Quartermaster/QuartermasterCreateScreen';
import {QuartermasterEditScreen} from '#src/Screens/Quartermaster/QuartermasterEditScreen';
import {QuartermasterHelpScreen} from '#src/Screens/Quartermaster/QuartermasterHelpScreen';
import {QuartermasterItemScreen} from '#src/Screens/Quartermaster/QuartermasterItemScreen';
import {QuartermasterListScreen} from '#src/Screens/Quartermaster/QuartermasterListScreen';
import {RegCodeManageScreen} from '#src/Screens/RegCode/RegCodeManageScreen';
import {RegCodeStatsScreen} from '#src/Screens/RegCode/RegCodeStatsScreen';
import {EventHelpScreen} from '#src/Screens/Schedule/EventHelpScreen';
import {PersonalEventHelpScreen} from '#src/Screens/Schedule/PersonalEventHelpScreen';
import {ScheduleDayHelpScreen} from '#src/Screens/Schedule/ScheduleDayHelpScreen';
import {ScheduleDayPlannerHelpScreen} from '#src/Screens/Schedule/ScheduleDayPlannerHelpScreen';
import {ScheduleDayPlannerScreen} from '#src/Screens/Schedule/ScheduleDayPlannerScreen';
import {ScheduleDayPlannerSubscribeScreen} from '#src/Screens/Schedule/ScheduleDayPlannerSubscribeScreen';
import {ScheduleDayScreen} from '#src/Screens/Schedule/ScheduleDayScreen';
import {ScheduleHelpScreen} from '#src/Screens/Schedule/ScheduleHelpScreen';
import {ScheduleImportHelpScreen} from '#src/Screens/Schedule/ScheduleImportHelpScreen';
import {ScheduleImportScreen} from '#src/Screens/Schedule/ScheduleImportScreen';
import {ScheduleOverlapHelpScreen} from '#src/Screens/Schedule/ScheduleOverlapHelpScreen';
import {ScheduleOverlapScreen} from '#src/Screens/Schedule/ScheduleOverlapScreen';
import {ScheduleRoomsScreen} from '#src/Screens/Schedule/ScheduleRoomsScreen';
import {SeamailAddParticipantScreen} from '#src/Screens/Seamail/SeamailAddParticipantScreen';
import {SeamailCreateHelpScreen} from '#src/Screens/Seamail/SeamailCreateHelpScreen';
import {SeamailCreateScreen} from '#src/Screens/Seamail/SeamailCreateScreen';
import {SeamailEditScreen} from '#src/Screens/Seamail/SeamailEditScreen';
import {SeamailHelpScreen} from '#src/Screens/Seamail/SeamailHelpScreen';
import {SeamailListHelpScreen} from '#src/Screens/Seamail/SeamailListHelpScreen';
import {SeamailListScreen} from '#src/Screens/Seamail/SeamailListScreen';
import {SeamailSearchHelpScreen} from '#src/Screens/Seamail/SeamailSearchHelpScreen';
import {SeamailSearchScreen} from '#src/Screens/Seamail/SeamailSearchScreen';
import {AccountRecoveryScreen} from '#src/Screens/Settings/Account/AccountRecoveryScreen';
import {AccountsHelpScreen} from '#src/Screens/Settings/Account/AccountsHelpScreen';
import {RecoveryKeyScreen} from '#src/Screens/Settings/Account/RecoveryKeyScreen';
import {UsernameLookupScreen} from '#src/Screens/Settings/Account/UsernameLookupScreen';
import {AppearanceSettingsScreen} from '#src/Screens/Settings/AppearanceSettingsScreen';
import {ChatSettingsScreen} from '#src/Screens/Settings/ChatSettingsScreen';
import {ConfigServerUrlScreen} from '#src/Screens/Settings/Config/ConfigServerUrlScreen';
import {TimeSettingsScreen} from '#src/Screens/Settings/Config/TimeSettingsScreen';
import {AlertKeywordsScreen} from '#src/Screens/Settings/Content/AlertKeywordsSettingsScreen';
import {DraftsSettingsScreen} from '#src/Screens/Settings/Content/DraftsSettingsScreen';
import {ForumSettingsScreen} from '#src/Screens/Settings/Content/ForumSettingsScreen';
import {ImageSettingsScreen} from '#src/Screens/Settings/Content/ImageSettingsScreen';
import {MuteKeywordsScreen} from '#src/Screens/Settings/Content/MuteKeywordsSettingsScreen';
import {ShareSettingsScreen} from '#src/Screens/Settings/Content/ShareSettingsScreen';
import {TodaySettingsScreen} from '#src/Screens/Settings/Content/TodaySettingsScreen';
import {CruiseSettingsScreen} from '#src/Screens/Settings/Developer/CruiseSettingsScreen';
import {LoggingHelpScreen} from '#src/Screens/Settings/LoggingHelpScreen';
import {NetworkHelpScreen} from '#src/Screens/Settings/NetworkHelpScreen';
import {NotificationLogHelpScreen} from '#src/Screens/Settings/Notifications/NotificationLogHelpScreen';
import {NotificationLogScreen} from '#src/Screens/Settings/Notifications/NotificationLogScreen';
import {SettingsScreen} from '#src/Screens/Settings/SettingsScreen';
import {ShutternautHomeScreen} from '#src/Screens/Shutternaut/ShutternautHomeScreen';
import {ShutternautManageScreen} from '#src/Screens/Shutternaut/ShutternautManageScreen';
import {SiteUIHelpScreen} from '#src/Screens/SiteUI/SiteUIHelpScreen';
import {SiteUILinkScreen} from '#src/Screens/SiteUI/SiteUILinkScreen';
import {SiteUIScreen} from '#src/Screens/SiteUI/SiteUIScreen';
import {SearchUsersScreen} from '#src/Screens/User/SearchUsersScreen';
import {UserDirectoryHelpScreen} from '#src/Screens/User/UserDirectoryHelpScreen';
import {UserDirectoryScreen} from '#src/Screens/User/UserDirectoryScreen';
import {UsernameProfileScreen} from '#src/Screens/User/UsernameProfileScreen';
import {UserPrivateNoteScreen} from '#src/Screens/User/UserPrivateNoteScreen';
import {UserProfileEditScreen} from '#src/Screens/User/UserProfileEditScreen';
import {UserProfileHelpScreen} from '#src/Screens/User/UserProfileHelpScreen';
import {UserProfileScreen} from '#src/Screens/User/UserProfileScreen';
import {UserProfileSelfHelpScreen} from '#src/Screens/User/UserProfileSelfHelpScreen';
import {UserProfilesHelpScreen} from '#src/Screens/User/UserProfilesHelpScreen';
import {UserRegCodeScreen} from '#src/Screens/User/UserRegCodeScreen';
import {UserSelfProfileScreen} from '#src/Screens/User/UserSelfProfileScreen';
import {UserFavoritesScreen, UsersListScreen} from '#src/Screens/User/UsersListScreen';

/**
 * Route identity for chat screens (seamail, LFG, private event), so each chat gets its own screen
 * instance. Without `getId`, a `navigate` to the screen that is already focused only replaces its
 * params, and React keeps the same component: a notification or link for another chat, tapped while
 * in a chat, reused that screen, carrying its frozen initial scroll index, `readyToShow`, read count
 * and socket de-dupe into the new chat (wrong position, or a FlashList crash when the stale index
 * was past the new chat's first page). With `getId`, a different chat pushes a new route, and the
 * same chat returns to its existing one.
 */
const getFezChatId = ({params}: {params?: {fezID: string}}) => params?.fezID;

/** Route identity for forum threads; see `getFezChatId`. */
const getForumThreadId = ({params}: {params?: {forumID: string}}) => params?.forumID;

/** Route identity for a forum thread opened at a post; see `getFezChatId`. */
const getForumThreadPostId = ({params}: {params?: {postID: string}}) => params?.postID;

/**
 * The "Common Screens" pattern was adopted from
 * https://github.com/bluesky-social/social-app/blob/8a40916cd4b0c3e32d3515dd41c55e55695ef2e2/src/Navigation.tsx#L96
 *
 * Common Screens get defined here, with an input Stack to create them on. They are then rendered
 * in every navigator that needs them (usually the content-related ones like Forums and Seamail rather
 * than internal ones such as Root or Settings.
 *
 * The whole point of this is to get around the fact that React Navigation popToTop()'s the current stack
 * when you hit the back button and `initial: false` is set (which was needed to prevent stuck navigators).
 * This led to undesirable behavior where tapping a users avatar in a seamail brought you to their profile,
 * but then back would take you to the Today screen. Back again would get you back to the seamail but this
 * is still sub optimal. By defining a User Profile Screen for the current stack we can ensure that back
 * goes back to where we expect it do since we're not hopping between stacks/tabs.
 *
 * Roots of drawer destinations (Help, Moderator, Admin, ...) are the exception: a stack registers only its own
 * destination's root (`ownRoot`), so each destination has one home (`withoutForeignDestinationRoots`).
 *
 * @param Stack The stack navigator whose `Screen` the screens are registered with.
 * @param ownRoot The root screen of the destination tab the stack belongs to. Undefined for any other stack.
 */
export const CommonScreens = (Stack: {Screen: React.ComponentType<any>}, ownRoot?: string) => {
  return withoutForeignDestinationRoots(
    <>
      <Stack.Screen
        name={CommonStackComponents.userProfileScreen}
        component={UserProfileScreen}
        options={{title: 'User Profile'}}
      />
      <Stack.Screen
        name={CommonStackComponents.usernameProfileScreen}
        component={UsernameProfileScreen}
        options={{title: 'User Profile'}}
      />
      <Stack.Screen
        name={CommonStackComponents.editUserProfileScreen}
        component={UserProfileEditScreen}
        options={{title: 'Edit Profile'}}
      />
      <Stack.Screen
        name={CommonStackComponents.userSelfProfileScreen}
        component={UserSelfProfileScreen}
        options={{title: 'Your Profile'}}
      />
      <Stack.Screen
        name={CommonStackComponents.userPrivateNoteScreen}
        component={UserPrivateNoteScreen}
        options={{title: 'Private Note'}}
      />
      <Stack.Screen
        name={CommonStackComponents.userRegCodeScreen}
        component={UserRegCodeScreen}
        options={{title: 'Registration'}}
      />
      <Stack.Screen
        name={CommonStackComponents.siteUIScreen}
        component={SiteUIScreen}
        options={{title: 'Twitarr Web UI'}}
      />
      <Stack.Screen name={CommonStackComponents.mapScreen} component={MapScreen} options={{title: 'Deck Map'}} />
      <Stack.Screen
        name={CommonStackComponents.accountRecoveryScreen}
        component={AccountRecoveryScreen}
        options={{title: 'Recovery'}}
      />
      <Stack.Screen
        name={CommonStackComponents.usernameLookupScreen}
        component={UsernameLookupScreen}
        options={{title: 'Find Username'}}
      />
      <Stack.Screen
        name={CommonStackComponents.recoveryKeyScreen}
        component={RecoveryKeyScreen}
        options={{title: 'Recovery Key', gestureEnabled: false, headerLeft: () => null}}
      />
      <Stack.Screen name={CommonStackComponents.reportScreen} component={ReportScreen} options={{title: 'Report'}} />
      <Stack.Screen
        name={CommonStackComponents.reportHelpScreen}
        component={ReportHelpScreen}
        options={{title: 'Report Help'}}
      />
      <Stack.Screen
        name={CommonStackComponents.communitySupportHomeScreen}
        component={CommunitySupportHomeScreen}
        options={{title: 'Community Support'}}
      />
      <Stack.Screen
        name={CommonStackComponents.communitySupportReportsScreen}
        component={CommunitySupportReportsScreen}
        options={{title: 'Reports'}}
      />
      <Stack.Screen
        name={CommonStackComponents.communitySupportReportScreen}
        component={CommunitySupportReportScreen}
        options={{title: 'Report'}}
      />
      <Stack.Screen
        name={CommonStackComponents.communitySupportReportCreateScreen}
        component={CommunitySupportReportCreateScreen}
        options={{title: 'New Report'}}
      />
      <Stack.Screen
        name={CommonStackComponents.communitySupportReportStatusScreen}
        component={CommunitySupportReportStatusScreen}
        options={{title: 'Change Status'}}
      />
      <Stack.Screen
        name={CommonStackComponents.communitySupportActionLogScreen}
        component={CommunitySupportActionLogScreen}
        options={{title: 'Community Support Log'}}
      />
      <Stack.Screen
        name={CommonStackComponents.communitySupportHelpScreen}
        component={CommunitySupportHelpScreen}
        options={{title: 'Community Support Help'}}
      />
      <Stack.Screen
        name={CommonStackComponents.moderatorHomeScreen}
        component={ModeratorHomeScreen}
        options={{title: 'Moderator'}}
      />
      <Stack.Screen
        name={CommonStackComponents.moderatorReportsScreen}
        component={ModeratorReportsScreen}
        options={({
          route,
        }: {
          route: RouteProp<CommonStackParamList, typeof CommonStackComponents.moderatorReportsScreen>;
        }) => ({
          title: route.params?.closed ? 'Closed Reports' : 'Open Reports',
        })}
      />
      <Stack.Screen
        name={CommonStackComponents.moderatorLogScreen}
        component={ModeratorLogScreen}
        options={{title: 'Moderator Log'}}
      />
      <Stack.Screen
        name={CommonStackComponents.shutternautReportScreen}
        component={ShutternautReportScreen}
        options={{title: 'Photographer Report'}}
      />
      <Stack.Screen
        name={CommonStackComponents.shutternautCalendarScreen}
        component={ShutternautCalendarScreen}
        options={{title: 'Shutternaut Calendar'}}
      />
      <Stack.Screen
        name={CommonStackComponents.shutternautHomeScreen}
        component={ShutternautHomeScreen}
        options={{title: 'Shutternauts'}}
      />
      <Stack.Screen
        name={CommonStackComponents.shutternautManageScreen}
        component={ShutternautManageScreen}
        options={{title: 'Manage Shutternauts'}}
      />
      <Stack.Screen
        name={CommonStackComponents.moderatorGuideScreen}
        component={ModeratorGuideScreen}
        options={{title: 'Moderator Guide'}}
      />
      <Stack.Screen
        name={CommonStackComponents.moderateForumPostScreen}
        component={ModerateForumPostScreen}
        options={{title: 'Moderate Forum Post'}}
      />
      <Stack.Screen
        name={CommonStackComponents.moderateForumThreadScreen}
        component={ModerateForumThreadScreen}
        options={{title: 'Moderate Forum Thread'}}
      />
      <Stack.Screen
        name={CommonStackComponents.moderateLfgScreen}
        component={ModerateLfgScreen}
        options={{title: 'Moderate LFG'}}
      />
      <Stack.Screen
        name={CommonStackComponents.moderateFezPostScreen}
        component={ModerateFezPostScreen}
        options={{title: 'Moderate Post'}}
      />
      <Stack.Screen
        name={CommonStackComponents.moderateProfileScreen}
        component={ModerateProfileScreen}
        options={{title: 'Moderate Profile'}}
      />
      <Stack.Screen
        name={CommonStackComponents.moderateChangeUsernameScreen}
        component={ModerateChangeUsernameScreen}
        options={{title: 'Edit Username'}}
      />
      <Stack.Screen
        name={CommonStackComponents.moderateUserScreen}
        component={ModerateUserScreen}
        options={{title: 'Moderate User'}}
      />
      <Stack.Screen
        name={CommonStackComponents.moderatePhotostreamScreen}
        component={ModeratePhotostreamScreen}
        options={{title: 'Moderate Photo'}}
      />
      <Stack.Screen
        name={CommonStackComponents.moderateQuartermasterScreen}
        component={ModerateQuartermasterScreen}
        options={{title: 'Moderate Item'}}
      />
      <Stack.Screen
        name={CommonStackComponents.quartermasterItemScreen}
        component={QuartermasterItemScreen}
        options={{title: 'Item'}}
      />
      <Stack.Screen
        name={CommonStackComponents.quartermasterCreateScreen}
        component={QuartermasterCreateScreen}
        options={{title: 'New Item'}}
      />
      <Stack.Screen
        name={CommonStackComponents.quartermasterEditScreen}
        component={QuartermasterEditScreen}
        options={{title: 'Edit Item'}}
      />
      <Stack.Screen
        name={CommonStackComponents.quartermasterHelpScreen}
        component={QuartermasterHelpScreen}
        options={{title: 'Quartermastarr Help'}}
      />
      <Stack.Screen
        name={CommonStackComponents.moderatePrivateEventScreen}
        component={ModeratePrivateEventScreen}
        options={{title: 'Moderate Private Event'}}
      />
      <Stack.Screen
        name={CommonStackComponents.moderateMicroKaraokeSongsScreen}
        component={ModerateMicroKaraokeSongsScreen}
        options={{title: 'Micro Karaoke'}}
      />
      <Stack.Screen
        name={CommonStackComponents.moderateMicroKaraokeSongScreen}
        component={ModerateMicroKaraokeSongScreen}
        options={{title: 'Moderate Song'}}
      />
      <Stack.Screen
        name={CommonStackComponents.easterEggScreen}
        component={EasterEggScreen}
        options={{title: 'Easter Egg'}}
      />
      <Stack.Screen
        name={CommonStackComponents.forumPostUserScreen}
        component={ForumPostUserScreen}
        options={{title: 'Posts by User'}}
      />
      <Stack.Screen
        name={CommonStackComponents.forumThreadUserScreen}
        component={ForumThreadUserScreen}
        options={{title: 'Forums by User'}}
      />
      <Stack.Screen name={CommonStackComponents.eventScreen} component={EventScreen} options={{title: 'Event'}} />
      <Stack.Screen
        name={CommonStackComponents.photostreamEventScreen}
        component={PhotostreamEventScreen}
        options={{title: 'Event Photos'}}
      />
      <Stack.Screen
        name={CommonStackComponents.photostreamUserScreen}
        component={PhotostreamUserScreen}
        options={{title: 'User Photos'}}
      />
      <Stack.Screen
        name={CommonStackComponents.forumCategoryScreen}
        component={ForumCategoryScreen}
        options={{title: 'Category'}}
      />
      <Stack.Screen
        name={CommonStackComponents.forumThreadSearchScreen}
        component={ForumThreadSearchScreen}
        options={{title: 'Forum Search'}}
      />
      <Stack.Screen
        name={CommonStackComponents.forumThreadCreateScreen}
        component={ForumThreadCreateScreen}
        options={{title: 'New Forum'}}
      />
      <Stack.Screen
        name={CommonStackComponents.forumThreadScreen}
        component={ForumThreadScreen}
        getId={getForumThreadId}
        options={{
          title: 'Forum',
        }}
      />
      <Stack.Screen
        name={CommonStackComponents.alertKeywordsScreen}
        component={AlertKeywordsScreen}
        options={{title: 'Alert Keywords'}}
      />
      <Stack.Screen
        name={CommonStackComponents.muteKeywordsScreen}
        component={MuteKeywordsScreen}
        options={{title: 'Mute Keywords'}}
      />
      <Stack.Screen
        name={CommonStackComponents.forumThreadPostScreen}
        component={ForumThreadPostScreen}
        getId={getForumThreadPostId}
        options={{
          title: 'Forum',
        }}
      />
      <Stack.Screen
        name={CommonStackComponents.forumPostEditScreen}
        component={ForumPostEditScreen}
        options={{title: 'Edit Post'}}
      />
      <Stack.Screen
        name={CommonStackComponents.seamailListScreen}
        component={SeamailListScreen}
        options={{title: 'Seamail'}}
      />
      <Stack.Screen
        name={CommonStackComponents.seamailSearchScreen}
        component={SeamailSearchScreen}
        options={{title: 'Search Seamail'}}
      />
      <Stack.Screen
        name={CommonStackComponents.seamailCreateScreen}
        component={SeamailCreateScreen}
        options={{title: 'New Seamail'}}
      />
      <Stack.Screen
        name={CommonStackComponents.forumPostMentionScreen}
        component={ForumPostMentionScreen}
        options={{title: 'Posts Mentioning You'}}
      />
      <Stack.Screen
        name={CommonStackComponents.forumPostPinnedScreen}
        component={ForumPostPinnedScreen}
        options={{title: 'Pinned Posts'}}
      />
      <Stack.Screen
        name={CommonStackComponents.configServerUrlScreen}
        component={ConfigServerUrlScreen}
        options={{title: 'Server URL'}}
      />
      <Stack.Screen
        name={CommonStackComponents.accountsHelpScreen}
        component={AccountsHelpScreen}
        options={{title: 'Accounts Help'}}
      />
      <Stack.Screen
        name={CommonStackComponents.networkHelpScreen}
        component={NetworkHelpScreen}
        options={{title: 'Network Troubleshooting'}}
      />
      <Stack.Screen
        name={CommonStackComponents.forumPostHashtagScreen}
        component={ForumPostHashtagScreen}
        options={{title: 'Hashtag'}}
      />
      <Stack.Screen
        name={CommonStackComponents.seamailChatScreen}
        component={FezChatScreen}
        getId={getFezChatId}
        // The simple headerTitle string below gets overwritten in the SeamailScreen component.
        // This is here as a performance optimization.
        // The reason it renders in the component is that deep linking doesnt pass in the title
        // so it has to figure it out.
        options={{title: FezTypeHelpers.getChatTitle(FezType.open)}}
      />
      <Stack.Screen
        name={CommonStackComponents.fezChatDetailsScreen}
        component={FezChatDetailsScreen}
        options={() => ({title: 'Chat Details'})}
      />
      <Stack.Screen
        name={CommonStackComponents.seamailAddParticipantScreen}
        component={SeamailAddParticipantScreen}
        options={{title: 'Add Participant'}}
      />
      <Stack.Screen
        name={CommonStackComponents.seamailEditScreen}
        component={SeamailEditScreen}
        options={{title: 'Edit Seamail'}}
      />
      <Stack.Screen
        name={CommonStackComponents.lfgCreateScreen}
        component={LfgCreateScreen}
        options={{title: 'New LFG'}}
      />
      <Stack.Screen
        name={CommonStackComponents.lfgScreen}
        component={LfgScreen}
        options={{title: 'Looking For Group'}}
      />
      <Stack.Screen
        name={CommonStackComponents.lfgParticipationScreen}
        component={LfgParticipationScreen}
        options={{title: 'Participation'}}
      />
      <Stack.Screen
        name={CommonStackComponents.lfgAddParticipantScreen}
        component={LfgAddParticipantScreen}
        options={{title: 'Add Participant'}}
      />
      <Stack.Screen
        name={CommonStackComponents.lfgChatScreen}
        component={FezChatScreen}
        getId={getFezChatId}
        options={{title: FezTypeHelpers.getChatTitle(FezType.activity)}}
      />
      <Stack.Screen
        name={CommonStackComponents.lfgEditScreen}
        component={LfgEditScreen}
        options={{title: 'Edit LFG'}}
      />
      <Stack.Screen
        name={CommonStackComponents.lfgSettingsScreen}
        component={LfgSettingsScreen}
        options={{title: 'LFG Settings'}}
      />
      <Stack.Screen
        name={CommonStackComponents.forumThreadEditScreen}
        component={ForumThreadEditScreen}
        options={{title: 'Edit Forum'}}
      />
      <Stack.Screen
        name={CommonStackComponents.appearanceSettingsScreen}
        component={AppearanceSettingsScreen}
        options={{title: 'Appearance'}}
      />
      <Stack.Screen
        name={CommonStackComponents.imageSettingsScreen}
        component={ImageSettingsScreen}
        options={{title: 'Image Settings'}}
      />
      <Stack.Screen
        name={CommonStackComponents.draftsSettingsScreen}
        component={DraftsSettingsScreen}
        options={{title: 'Drafts & Pending'}}
      />
      <Stack.Screen
        name={CommonStackComponents.shareSettingsScreen}
        component={ShareSettingsScreen}
        options={{title: 'Share Settings'}}
      />
      <Stack.Screen
        name={CommonStackComponents.personalEventScreen}
        component={PersonalEventScreen}
        options={{title: 'Private Event'}}
      />
      <Stack.Screen
        name={CommonStackComponents.personalEventEditScreen}
        component={PersonalEventEditScreen}
        options={{title: 'Edit Private Event'}}
      />
      <Stack.Screen
        name={CommonStackComponents.personalEventCreateScreen}
        component={PersonalEventCreateScreen}
        options={{title: 'Create Private Event'}}
      />
      <Stack.Screen
        name={CommonStackComponents.userProfileHelpScreen}
        component={UserProfileHelpScreen}
        options={{title: 'Profile Help'}}
      />
      <Stack.Screen
        name={CommonStackComponents.userProfilesHelpScreen}
        component={UserProfilesHelpScreen}
        options={{title: 'User Profiles Help'}}
      />
      <Stack.Screen
        name={CommonStackComponents.userProfileSelfHelpScreen}
        component={UserProfileSelfHelpScreen}
        options={{title: 'Your Profile Help'}}
      />
      <Stack.Screen
        name={CommonStackComponents.usersListScreen}
        component={UsersListScreen}
        options={({route}: {route: RouteProp<CommonStackParamList, 'UsersListScreen'>}) => ({
          title: USER_RELATION_SCREEN_TITLES[route.params?.mode ?? 'favorite'],
        })}
      />
      <Stack.Screen
        name={CommonStackComponents.userFavoritesScreen}
        component={UserFavoritesScreen}
        options={{title: USER_RELATION_SCREEN_TITLES.favorite}}
      />
      <Stack.Screen
        name={CommonStackComponents.searchUsersScreen}
        component={SearchUsersScreen}
        options={({route}: {route: RouteProp<CommonStackParamList, 'SearchUsersScreen'>}) => ({
          title: USER_RELATION_SEARCH_SCREEN_TITLES[route.params.mode],
        })}
      />
      <Stack.Screen
        name={CommonStackComponents.userDirectoryHelpScreen}
        component={UserDirectoryHelpScreen}
        options={{title: 'Directory Help'}}
      />
      <Stack.Screen
        name={CommonStackComponents.forumSettingsScreen}
        component={ForumSettingsScreen}
        options={{title: 'Forum Settings'}}
      />
      <Stack.Screen
        name={CommonStackComponents.todaySettingsScreen}
        component={TodaySettingsScreen}
        options={{title: 'Today Settings'}}
      />
      <Stack.Screen
        name={CommonStackComponents.forumHelpScreen}
        component={ForumHelpScreen}
        options={{title: 'Forum Help'}}
      />
      <Stack.Screen
        name={CommonStackComponents.forumCategoriesHelpScreen}
        component={ForumCategoriesHelpScreen}
        options={{title: 'Categories Help'}}
      />
      <Stack.Screen
        name={CommonStackComponents.forumCategoryHelpScreen}
        component={ForumCategoryHelpScreen}
        options={{title: 'Category Help'}}
      />
      <Stack.Screen
        name={CommonStackComponents.forumThreadHelpScreen}
        component={ForumThreadHelpScreen}
        options={{title: 'Thread Help'}}
      />
      <Stack.Screen
        name={CommonStackComponents.forumThreadCreateHelpScreen}
        component={ForumThreadCreateHelpScreen}
        options={{title: 'Create Thread Help'}}
      />
      <Stack.Screen
        name={CommonStackComponents.forumThreadSearchHelpScreen}
        component={ForumThreadSearchHelpScreen}
        options={{title: 'Thread Search Help'}}
      />
      <Stack.Screen
        name={CommonStackComponents.forumPostSearchHelpScreen}
        component={ForumPostSearchHelpScreen}
        options={{title: 'Post Search Help'}}
      />
      <Stack.Screen
        name={CommonStackComponents.forumPostMentionHelpScreen}
        component={ForumPostMentionHelpScreen}
        options={{title: 'Mentions Help'}}
      />
      <Stack.Screen
        name={CommonStackComponents.keywordsHelpScreen}
        component={KeywordsHelpScreen}
        options={{title: 'Keywords Help'}}
      />
      <Stack.Screen
        name={CommonStackComponents.scheduleHelpScreen}
        component={ScheduleHelpScreen}
        options={{title: 'Schedule Help'}}
      />
      <Stack.Screen
        name={CommonStackComponents.scheduleDayHelpScreen}
        component={ScheduleDayHelpScreen}
        options={{title: 'Schedule Day Help'}}
      />
      <Stack.Screen
        name={CommonStackComponents.scheduleDayPlannerHelpScreen}
        component={ScheduleDayPlannerHelpScreen}
        options={{title: 'Day Planner Help'}}
      />
      <Stack.Screen
        name={CommonStackComponents.scheduleImportHelpScreen}
        component={ScheduleImportHelpScreen}
        options={{title: 'Schedule Import Help'}}
      />
      <Stack.Screen
        name={CommonStackComponents.scheduleOverlapHelpScreen}
        component={ScheduleOverlapHelpScreen}
        options={{title: 'Overlapping Events Help'}}
      />
      <Stack.Screen
        name={CommonStackComponents.forumPostSearchScreen}
        component={ForumPostSearchScreen}
        options={{title: 'Post Search'}}
      />
      <Stack.Screen
        name={CommonStackComponents.seamailHelpScreen}
        component={SeamailHelpScreen}
        options={{title: 'Seamail Help'}}
      />
      <Stack.Screen
        name={CommonStackComponents.seamailListHelpScreen}
        component={SeamailListHelpScreen}
        options={{title: 'Seamail List Help'}}
      />
      <Stack.Screen
        name={CommonStackComponents.seamailSearchHelpScreen}
        component={SeamailSearchHelpScreen}
        options={{title: 'Seamail Search Help'}}
      />
      <Stack.Screen
        name={CommonStackComponents.seamailCreateHelpScreen}
        component={SeamailCreateHelpScreen}
        options={{title: 'Seamail Create Help'}}
      />
      <Stack.Screen
        name={CommonStackComponents.chatSettingsScreen}
        component={ChatSettingsScreen}
        options={{title: 'Chat Settings'}}
      />
      <Stack.Screen
        name={CommonStackComponents.fezChatHelpScreen}
        component={FezChatHelpScreen}
        options={{title: 'Chat Help'}}
      />
      <Stack.Screen
        name={CommonStackComponents.fezChatDetailsHelpScreen}
        component={FezChatDetailsHelpScreen}
        options={{title: 'Chat Details Help'}}
      />
      <Stack.Screen
        name={CommonStackComponents.siteUILinkScreen}
        component={SiteUILinkScreen}
        options={{title: 'Twitarr'}}
      />
      <Stack.Screen
        name={CommonStackComponents.performerScreen}
        component={PerformerScreen}
        options={{title: 'Performer'}}
      />
      <Stack.Screen
        name={CommonStackComponents.performerHelpScreen}
        component={PerformerHelpScreen}
        options={{title: 'Performer Help'}}
      />
      <Stack.Screen
        name={CommonStackComponents.siteUIHelpScreen}
        component={SiteUIHelpScreen}
        options={{title: 'Webview Help'}}
      />
      <Stack.Screen
        name={CommonStackComponents.disabledHelpScreen}
        component={DisabledHelpScreen}
        options={{title: 'Disabled Feature Help'}}
      />
      <Stack.Screen
        name={CommonStackComponents.lfgHelpScreen}
        component={LfgHelpScreen}
        options={{title: 'Looking For Group Help'}}
      />
      <Stack.Screen
        name={CommonStackComponents.lfgListHelpScreen}
        component={LfgListHelpScreen}
        options={{title: 'LFG List Help'}}
      />
      <Stack.Screen
        name={CommonStackComponents.lfgCreateHelpScreen}
        component={LfgCreateHelpScreen}
        options={{title: 'New LFG Help'}}
      />
      <Stack.Screen
        name={CommonStackComponents.lfgParticipationHelpScreen}
        component={LfgParticipationHelpScreen}
        options={{title: 'LFG Participation Help'}}
      />
      <Stack.Screen
        name={CommonStackComponents.eventHelpScreen}
        component={EventHelpScreen}
        options={({route}: {route: RouteProp<CommonStackParamList, 'EventHelpScreen'>}) => ({
          title: route.params?.mode === 'shadow' ? 'Shadow Event Help' : 'Official Event Help',
        })}
      />
      <Stack.Screen
        name={CommonStackComponents.personalEventHelpScreen}
        component={PersonalEventHelpScreen}
        options={{title: 'Private Event Help'}}
      />
      <Stack.Screen
        name={CommonStackComponents.mainTimeZoneScreen}
        component={MainTimeZoneScreen}
        options={{title: 'Time Zones'}}
      />
      <Stack.Screen
        name={CommonStackComponents.timeZoneHelpScreen}
        component={TimeZoneHelpScreen}
        options={{title: 'Time Zone Help'}}
      />
      <Stack.Screen
        name={CommonStackComponents.timeSettingsScreen}
        component={TimeSettingsScreen}
        options={{title: 'Time Settings'}}
      />
      <Stack.Screen
        name={CommonStackComponents.privateEventChatScreen}
        component={FezChatScreen}
        getId={getFezChatId}
        options={{title: FezTypeHelpers.getChatTitle(FezType.privateEvent)}}
      />
      <Stack.Screen
        name={CommonStackComponents.scheduleDayPlannerSubscribeScreen}
        component={ScheduleDayPlannerSubscribeScreen}
        options={{title: 'Subscribe to Day Planner'}}
      />
      <Stack.Screen
        name={CommonStackComponents.scheduleImportScreen}
        component={ScheduleImportScreen}
        options={{title: 'Schedule Import'}}
      />
      <Stack.Screen
        name={CommonStackComponents.cruiseSettingsScreen}
        component={CruiseSettingsScreen}
        options={{title: 'Cruise Settings'}}
      />
      <Stack.Screen
        name={CommonStackComponents.eventSearchScreen}
        component={EventSearchScreen}
        options={{title: 'Search Events'}}
      />
      <Stack.Screen
        name={CommonStackComponents.eventLocationScreen}
        component={EventLocationScreen}
        options={{title: 'Events by Location'}}
      />
      <Stack.Screen
        name={CommonStackComponents.eventAddPerformerScreen}
        component={EventAddPerformerScreen}
        options={{title: 'Add Performer'}}
      />
      <Stack.Screen
        name={CommonStackComponents.performerCreateScreen}
        component={PerformerCreateScreen}
        options={{title: 'Create Performer'}}
      />
      <Stack.Screen
        name={CommonStackComponents.performerEditScreen}
        component={PerformerEditScreen}
        options={{title: 'Edit Performer'}}
      />
      <Stack.Screen
        name={CommonStackComponents.performerSelfScreen}
        component={PerformerSelfScreen}
        options={{title: 'Performer Bio'}}
      />
      <Stack.Screen
        name={CommonStackComponents.eventPerformersManageScreen}
        component={EventPerformersManageScreen}
        options={{title: 'Manage Performers'}}
      />
      <Stack.Screen
        name={CommonStackComponents.eventSettingsScreen}
        component={EventSettingsScreen}
        options={{title: 'Schedule Settings'}}
      />
      <Stack.Screen
        name={CommonStackComponents.scheduleDayScreen}
        component={ScheduleDayScreen}
        options={{title: 'Schedule'}}
      />
      <Stack.Screen
        name={CommonStackComponents.scheduleDayPlannerScreen}
        component={ScheduleDayPlannerScreen}
        options={{title: 'Day Planner'}}
      />
      <Stack.Screen
        name={CommonStackComponents.scheduleOverlapScreen}
        component={ScheduleOverlapScreen}
        options={{title: 'Overlapping'}}
      />
      <Stack.Screen
        name={CommonStackComponents.scheduleRoomsScreen}
        component={ScheduleRoomsScreen}
        options={{title: 'Rooms'}}
      />
      <Stack.Screen
        name={CommonStackComponents.preRegistrationHelpScreen}
        component={PreRegistrationHelpScreen}
        options={{title: 'Pre-Registration Help'}}
      />
      <Stack.Screen
        name={CommonStackComponents.helpIndexScreen}
        component={HelpManualScreen}
        options={{title: 'Help Manual'}}
      />
      <Stack.Screen
        name={CommonStackComponents.mainHelpScreen}
        component={MainHelpScreen}
        options={{title: 'General Help'}}
      />
      <Stack.Screen
        name={CommonStackComponents.aboutTricordarrScreen}
        component={AboutTricordarrScreen}
        options={{title: 'About Tricordarr'}}
      />
      <Stack.Screen
        name={CommonStackComponents.aboutTwitarrScreen}
        component={AboutTwitarrScreen}
        options={{title: 'About Twitarr'}}
      />
      <Stack.Screen
        name={CommonStackComponents.privacyScreen}
        component={PrivacyScreen}
        options={{title: 'Privacy Policy'}}
      />
      <Stack.Screen
        name={CommonStackComponents.shutternautHelpScreen}
        component={ShutternautHelpScreen}
        options={{title: 'Shutternaut Help'}}
      />
      <Stack.Screen
        name={CommonStackComponents.moderatorHelpScreen}
        component={ModeratorHelpScreen}
        options={{title: 'Moderator Help'}}
      />
      <Stack.Screen
        name={CommonStackComponents.boardgameHelpScreen}
        component={BoardgameHelpScreen}
        options={{title: 'Board Game Help'}}
      />
      <Stack.Screen
        name={CommonStackComponents.photostreamHelpScreen}
        component={PhotostreamHelpScreen}
        options={{title: 'Photostream Help'}}
      />
      <Stack.Screen
        name={CommonStackComponents.karaokeHelpScreen}
        component={KaraokeHelpScreen}
        options={{title: 'Karaoke Help'}}
      />
      <Stack.Screen
        name={CommonStackComponents.microKaraokeHelpScreen}
        component={MicroKaraokeHelpScreen}
        options={{title: 'Microkaraoke Help'}}
      />
      <Stack.Screen
        name={CommonStackComponents.mapHelpScreen}
        component={MapHelpScreen}
        options={{title: 'Map Help'}}
      />
      <Stack.Screen
        name={CommonStackComponents.cruiseHelpScreen}
        component={CruiseHelpScreen}
        options={{title: 'Cruise Help'}}
      />
      <Stack.Screen
        name={CommonStackComponents.dailyThemeHelpScreen}
        component={DailyThemeHelpScreen}
        options={{title: 'Daily Theme Help'}}
      />
      <Stack.Screen
        name={CommonStackComponents.dailyThemesScreen}
        component={DailyThemesScreen}
        options={{title: 'Daily Themes'}}
      />
      <Stack.Screen
        name={CommonStackComponents.dailyThemeScreen}
        component={DailyThemeScreen}
        options={{title: 'Daily Theme'}}
      />
      <Stack.Screen
        name={CommonStackComponents.todayHelpScreen}
        component={TodayHelpScreen}
        options={{title: 'Today Help'}}
      />
      <Stack.Screen
        name={CommonStackComponents.easterEggHelpScreen}
        component={EasterEggHelpScreen}
        options={{title: '...... why?'}}
      />
      <Stack.Screen
        name={CommonStackComponents.loggingHelpScreen}
        component={LoggingHelpScreen}
        options={{title: 'Logging Help'}}
      />
      <Stack.Screen
        name={CommonStackComponents.krakenTalkCreateScreen}
        component={KrakenTalkCreateScreen}
        options={{title: 'New Call'}}
      />
      <Stack.Screen
        name={CommonStackComponents.krakenTalkReceiveScreen}
        component={KrakenTalkReceiveScreen}
        options={{title: 'Incoming Call'}}
      />
      <Stack.Screen
        name={CommonStackComponents.krakenTalkActiveCallScreen}
        component={KrakenTalkActiveCallScreen}
        options={{title: 'Call', headerShown: false}}
      />
      <Stack.Screen
        name={CommonStackComponents.krakenTalkHelpScreen}
        component={KrakenTalkHelpScreen}
        options={{title: 'KrakenTalk Help'}}
      />
      <Stack.Screen
        name={CommonStackComponents.adminScreen}
        component={AdminScreen}
        options={{title: 'Server Admin'}}
      />
      <Stack.Screen
        name={CommonStackComponents.adminHelpScreen}
        component={AdminHelpScreen}
        options={{title: 'Server Admin Help'}}
      />
      <Stack.Screen
        name={CommonStackComponents.adminAnnouncementsScreen}
        component={AdminAnnouncementsScreen}
        options={{title: 'Announcements'}}
      />
      <Stack.Screen
        name={CommonStackComponents.adminAnnouncementEditScreen}
        component={AdminAnnouncementEditScreen}
        options={{title: 'Announcement'}}
      />
      <Stack.Screen
        name={CommonStackComponents.announcementHelpScreen}
        component={AnnouncementHelpScreen}
        options={{title: 'Announcements Help'}}
      />
      <Stack.Screen
        name={CommonStackComponents.registrationCodeHelpScreen}
        component={RegistrationCodeHelpScreen}
        options={{title: 'Registration Code Help'}}
      />
      <Stack.Screen
        name={CommonStackComponents.adminDailyThemeScheduleScreen}
        component={AdminDailyThemeScheduleScreen}
        options={{title: 'Load From Schedule'}}
      />
      <Stack.Screen
        name={CommonStackComponents.adminDailyThemeEditScreen}
        component={AdminDailyThemeEditScreen}
        options={{title: 'Daily Theme'}}
      />
      <Stack.Screen
        name={CommonStackComponents.adminClientAppsScreen}
        component={AdminClientAppsScreen}
        options={{title: 'Client Apps'}}
      />
      <Stack.Screen
        name={CommonStackComponents.adminClientAppEditScreen}
        component={AdminClientAppEditScreen}
        options={{title: 'Client App'}}
      />
      <Stack.Screen
        name={CommonStackComponents.adminClientAppsHelpScreen}
        component={AdminClientAppsHelpScreen}
        options={{title: 'Client Apps Help'}}
      />
      <Stack.Screen
        name={CommonStackComponents.adminLocationsScreen}
        component={AdminLocationsScreen}
        options={{title: 'Locations'}}
      />
      <Stack.Screen
        name={CommonStackComponents.adminLocationEditScreen}
        component={AdminLocationEditScreen}
        options={{title: 'Location'}}
      />
      <Stack.Screen
        name={CommonStackComponents.adminLocationsSchedScreen}
        component={AdminLocationsSchedScreen}
        options={{title: 'Sync with Sched'}}
      />
      <Stack.Screen
        name={CommonStackComponents.adminLocationsSchedVerifyScreen}
        component={AdminLocationsSchedVerifyScreen}
        options={{title: 'Review Sched Update'}}
      />
      <Stack.Screen
        name={CommonStackComponents.adminLocationsHelpScreen}
        component={AdminLocationsHelpScreen}
        options={{title: 'Locations Help'}}
      />
      <Stack.Screen
        name={CommonStackComponents.adminServerSettingsScreen}
        component={AdminServerSettingsScreen}
        options={{title: 'Server Settings'}}
      />
      <Stack.Screen
        name={CommonStackComponents.adminServerSettingsHelpScreen}
        component={AdminServerSettingsHelpScreen}
        options={{title: 'Server Settings Help'}}
      />
      <Stack.Screen
        name={CommonStackComponents.adminFeaturesScreen}
        component={AdminFeaturesScreen}
        options={{title: 'Disabled Features'}}
      />
      <Stack.Screen
        name={CommonStackComponents.adminRollupScreen}
        component={AdminRollupScreen}
        options={{title: 'Server Counts'}}
      />
      <Stack.Screen
        name={CommonStackComponents.adminAuditLogScreen}
        component={AdminAuditLogScreen}
        options={{title: 'Audit Log'}}
      />
      <Stack.Screen
        name={CommonStackComponents.adminAuditLogHelpScreen}
        component={AdminAuditLogHelpScreen}
        options={{title: 'Audit Log Help'}}
      />
      <Stack.Screen
        name={CommonStackComponents.adminTimeZonesScreen}
        component={AdminTimeZonesScreen}
        options={{title: 'Time Zones'}}
      />
      <Stack.Screen
        name={CommonStackComponents.adminScheduleScreen}
        component={AdminScheduleScreen}
        options={{title: 'Schedule Manager'}}
      />
      <Stack.Screen
        name={CommonStackComponents.adminScheduleManageScreen}
        component={AdminScheduleManageScreen}
        options={{title: 'Manage Schedule'}}
      />
      <Stack.Screen
        name={CommonStackComponents.adminScheduleLogListScreen}
        component={AdminScheduleLogListScreen}
        options={{title: 'Update Log'}}
      />
      <Stack.Screen
        name={CommonStackComponents.adminScheduleHelpScreen}
        component={AdminScheduleHelpScreen}
        options={{title: 'Schedule Help'}}
      />
      <Stack.Screen
        name={CommonStackComponents.adminScheduleVerifyScreen}
        component={AdminScheduleVerifyScreen}
        options={{title: 'Verify Schedule'}}
      />
      <Stack.Screen
        name={CommonStackComponents.adminScheduleLogScreen}
        component={AdminScheduleLogScreen}
        options={{title: 'Schedule Log'}}
      />
      <Stack.Screen
        name={CommonStackComponents.regCodeManageScreen}
        component={RegCodeManageScreen}
        options={{title: 'Registration Codes'}}
      />
      <Stack.Screen
        name={CommonStackComponents.regCodeStatsScreen}
        component={RegCodeStatsScreen}
        options={{title: 'Registration Stats'}}
      />
      <Stack.Screen
        name={CommonStackComponents.adminDiscordRegCodeScreen}
        component={AdminDiscordRegCodeScreen}
        options={{title: 'Discord Codes'}}
      />
      <Stack.Screen
        name={CommonStackComponents.adminUserRolesScreen}
        component={AdminUserRolesScreen}
        options={{title: 'User Roles'}}
      />
      <Stack.Screen
        name={CommonStackComponents.adminAccessLevelsScreen}
        component={AdminAccessLevelsScreen}
        options={{title: 'Access Levels'}}
      />
      <Stack.Screen
        name={CommonStackComponents.adminBulkUserScreen}
        component={AdminBulkUserScreen}
        options={{title: 'Bulk User Import'}}
      />
      <Stack.Screen
        name={CommonStackComponents.adminPerformersScreen}
        component={AdminPerformersScreen}
        options={{title: 'Performers'}}
      />
      <Stack.Screen
        name={CommonStackComponents.adminPerformerBulkScreen}
        component={AdminPerformerBulkScreen}
        options={{title: 'Bulk Performer Import'}}
      />
      <Stack.Screen
        name={CommonStackComponents.adminPerformerBulkVerifyScreen}
        component={AdminPerformerBulkVerifyScreen}
        options={{title: 'Verify Performer Import'}}
      />
      <Stack.Screen
        name={CommonStackComponents.adminPerformerLinkScreen}
        component={AdminPerformerLinkScreen}
        options={{title: 'Performer Links'}}
      />
      <Stack.Screen
        name={CommonStackComponents.adminPerformersHelpScreen}
        component={AdminPerformersHelpScreen}
        options={{title: 'Performer Help'}}
      />
      <Stack.Screen
        name={CommonStackComponents.adminKaraokeScreen}
        component={AdminKaraokeScreen}
        options={{title: 'Karaoke Catalog'}}
      />
      <Stack.Screen
        name={CommonStackComponents.adminBoardgamesScreen}
        component={AdminBoardgamesScreen}
        options={{title: 'Board Game Catalog'}}
      />
      <Stack.Screen
        name={CommonStackComponents.huntManageScreen}
        component={HuntManageScreen}
        options={{title: 'Manage Puzzle Hunts'}}
      />
      <Stack.Screen name={CommonStackComponents.huntEditScreen} component={HuntEditScreen} options={{title: 'Hunt'}} />
      <Stack.Screen
        name={CommonStackComponents.huntPuzzleEditScreen}
        component={HuntPuzzleEditScreen}
        options={{title: 'Puzzle'}}
      />
      <Stack.Screen
        name={CommonStackComponents.huntManageHelpScreen}
        component={HuntManageHelpScreen}
        options={{title: 'Manage Puzzle Hunts Help'}}
      />
      <Stack.Screen name={CommonStackComponents.huntScreen} component={HuntScreen} options={{title: 'Puzzle Hunt'}} />
      <Stack.Screen
        name={CommonStackComponents.huntPuzzleScreen}
        component={HuntPuzzleScreen}
        options={{title: 'Puzzle'}}
      />
      <Stack.Screen
        name={CommonStackComponents.huntHelpScreen}
        component={HuntHelpScreen}
        options={{title: 'Puzzle Hunt Help'}}
      />
      <Stack.Screen
        name={CommonStackComponents.adminEventFeedbackScreen}
        component={AdminEventFeedbackScreen}
        options={{title: 'Shadow Event Feedback'}}
      />
      <Stack.Screen
        name={CommonStackComponents.adminEventFeedbackReportsScreen}
        component={AdminEventFeedbackReportsScreen}
        options={{title: 'Feedback Responses'}}
      />
      <Stack.Screen
        name={CommonStackComponents.adminEventFeedbackStatsScreen}
        component={AdminEventFeedbackStatsScreen}
        options={{title: 'Feedback Stats'}}
      />
      <Stack.Screen
        name={CommonStackComponents.adminEventFeedbackReportScreen}
        component={AdminEventFeedbackReportScreen}
        options={{title: 'Feedback Report'}}
      />
      <Stack.Screen
        name={CommonStackComponents.adminDailyReportsScreen}
        component={AdminDailyReportsScreen}
        options={{title: 'Daily Reports'}}
      />
      <Stack.Screen
        name={CommonStackComponents.adminDailyReportScreen}
        component={AdminDailyReportScreen}
        options={{title: 'Daily Report'}}
      />
      <Stack.Screen
        name={CommonStackComponents.adminDailyReportCreateScreen}
        component={AdminDailyReportCreateScreen}
        options={{title: 'New Daily Report'}}
      />
      <Stack.Screen
        name={CommonStackComponents.adminDailyReportDetailsEditScreen}
        component={AdminDailyReportDetailsEditScreen}
        options={{title: 'Report Title and Period'}}
      />
      <Stack.Screen
        name={CommonStackComponents.adminDailyReportSectionEditScreen}
        component={AdminDailyReportSectionEditScreen}
        options={{title: 'Edit Section'}}
      />
      <Stack.Screen
        name={CommonStackComponents.adminDailyReportsHelpScreen}
        component={AdminDailyReportsHelpScreen}
        options={{title: 'Daily Reports Help'}}
      />
      <Stack.Screen
        name={CommonStackComponents.eventFeedbackSelectScreen}
        component={EventFeedbackSelectScreen}
        options={{title: 'Event Feedback'}}
      />
      <Stack.Screen
        name={CommonStackComponents.eventFeedbackFormScreen}
        component={EventFeedbackFormScreen}
        options={{title: 'Event Feedback'}}
      />
      <Stack.Screen
        name={CommonStackComponents.eventFeedbackHelpScreen}
        component={EventFeedbackHelpScreen}
        options={{title: 'Event Feedback Help'}}
      />
      <Stack.Screen
        name={CommonStackComponents.notificationLogScreen}
        component={NotificationLogScreen}
        options={{title: 'Notification Log'}}
      />
      <Stack.Screen
        name={CommonStackComponents.notificationLogHelpScreen}
        component={NotificationLogHelpScreen}
        options={{title: 'Notification Log Help'}}
      />
      <Stack.Screen
        name={CommonStackComponents.settingsScreen}
        component={SettingsScreen}
        options={{title: 'Settings'}}
      />
      <Stack.Screen name={CommonStackComponents.faqScreen} component={FaqScreen} options={{title: 'FAQ'}} />
      <Stack.Screen
        name={CommonStackComponents.diningMenusScreen}
        component={DiningMenusScreen}
        options={{title: 'Dining Menus'}}
      />
      <Stack.Screen
        name={CommonStackComponents.diningVenueScreen}
        component={DiningVenueScreen}
        options={{title: 'Venue'}}
      />
      <Stack.Screen
        name={CommonStackComponents.diningMenuScreen}
        component={DiningMenuScreen}
        options={{title: 'Menu'}}
      />
      <Stack.Screen
        name={CommonStackComponents.userDirectoryScreen}
        component={UserDirectoryScreen}
        options={{title: 'Directory'}}
      />
      <Stack.Screen
        name={CommonStackComponents.mainConductScreen}
        component={MainConductScreen}
        options={{title: 'Code of Conduct'}}
      />
      <Stack.Screen
        name={CommonStackComponents.photostreamScreen}
        component={PhotostreamScreen}
        options={{title: 'Photo Stream'}}
      />
      <Stack.Screen
        name={CommonStackComponents.quartermasterListScreen}
        component={QuartermasterListScreen}
        options={{title: 'Quartermastarr'}}
      />
      <Stack.Screen
        name={CommonStackComponents.photostreamImageCreateScreen}
        component={PhotostreamImageCreateScreen}
        options={{title: 'Upload'}}
      />
      <Stack.Screen
        name={CommonStackComponents.microKaraokeListScreen}
        component={MicroKaraokeListScreen}
        options={{title: 'Song List'}}
      />
      <Stack.Screen
        name={CommonStackComponents.microKaraokeSongScreen}
        component={MicroKaraokeSongScreen}
        options={{title: 'Song'}}
      />
      <Stack.Screen
        name={CommonStackComponents.performerListScreen}
        component={PerformerListScreen}
        options={{title: 'Performers'}}
      />
      <Stack.Screen
        name={CommonStackComponents.performerSearchScreen}
        component={PerformerSearchScreen}
        options={{title: 'Search Performers'}}
      />
      <Stack.Screen
        name={CommonStackComponents.boardgameListScreen}
        component={BoardgameListScreen}
        options={{title: 'Board Games'}}
      />
      <Stack.Screen
        name={CommonStackComponents.boardgameScreen}
        component={BoardgameScreen}
        options={{title: 'Board Game'}}
      />
      <Stack.Screen
        name={CommonStackComponents.boardgameSearchScreen}
        component={BoardgameSearchScreen}
        options={{title: 'Search'}}
      />
      <Stack.Screen
        name={CommonStackComponents.boardgameRecommendScreen}
        component={BoardgameRecommendScreen}
        options={{title: 'Game Guide'}}
      />
      <Stack.Screen
        name={CommonStackComponents.boardgameExpansionsScreen}
        component={BoardgameExpansionsScreen}
        options={{title: 'Expansions'}}
      />
      <Stack.Screen
        name={CommonStackComponents.boardgameCreateLfgScreen}
        component={BoardgameCreateLfgScreen}
        options={{title: 'Create LFG'}}
      />
      <Stack.Screen
        name={CommonStackComponents.karaokePerformanceListScreen}
        component={KaraokePerformanceListScreen}
        options={{title: 'Karaoke'}}
      />
      <Stack.Screen
        name={CommonStackComponents.karaokeSearchScreen}
        component={KaraokeSearchScreen}
        options={{title: 'Search Library'}}
      />
      <Stack.Screen
        name={CommonStackComponents.karaokeFavoritesListScreen}
        component={KaraokeFavoritesListScreen}
        options={{title: 'Favorites'}}
      />
      <Stack.Screen
        name={CommonStackComponents.karaokeLogPerformanceScreen}
        component={KaraokeLogPerformanceScreen}
        options={{title: 'Log Performance'}}
      />
      <Stack.Screen
        name={CommonStackComponents.huntListScreen}
        component={HuntListScreen}
        options={{title: 'Puzzle Hunts'}}
      />
    </>,
    ownRoot,
    'common',
  );
};
