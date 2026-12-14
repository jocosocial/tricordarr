import type {PathConfig, PathConfigMap} from '@react-navigation/core';
import type {LinkingOptions} from '@react-navigation/native';
import type {z} from 'zod';

import {ReportContentType} from '#src/Enums/ReportContentType';
import {splitDestinationLinkScreens} from '#src/Libraries/Drawer/Destinations';
import {queryFieldParser} from '#src/Libraries/Network/QueryDecoding';
import {getPath} from '#src/Libraries/RouteDefinitions';
import {appLinkPrefix, universalLinkHosts} from '#src/Libraries/UrlParser';
import {ElevationQuerySchema, ModerateIntentQuerySchema} from '#src/Navigation/RouteParams/CommonRouteParams';
import {ForumThreadPostQuerySchema, ForumThreadQuerySchema} from '#src/Navigation/RouteParams/ForumRouteParams';
import {
  ChatQuerySchema,
  LfgCreateQuerySchema,
  LfgListQuerySchema,
  SeamailChatQuerySchema,
} from '#src/Navigation/RouteParams/LfgRouteParams';
import {type ChatStackParamList, ChatStackScreenComponents} from '#src/Navigation/Stacks/Chat/ChatStackComponents';
import {CommonStackComponents} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {ForumStackComponents, type ForumStackParamList} from '#src/Navigation/Stacks/Forum/ForumStackComponents';
import {LfgStackComponents, type LfgStackParamList} from '#src/Navigation/Stacks/Lfg/LfgStackComponents';
import {MainStackComponents, type MainStackParamList} from '#src/Navigation/Stacks/Main/MainStackComponents';
import {OobeStackComponents} from '#src/Navigation/Stacks/Oobe/OobeStackComponents';
import {RootStackComponents, type RootStackParamList} from '#src/Navigation/Stacks/Root/RootStackComponents';
import type {ScheduleStackParamList} from '#src/Navigation/Stacks/Schedule/ScheduleStackComponents';
import {SettingsStackScreenComponents} from '#src/Navigation/Stacks/Settings/SettingsStackComponents';
import {QuartermasterListQuerySchema} from '#src/Structs/QueryStructs';

type DeepLinksConfig<ParamList extends {}> = {
  initialRouteName?: keyof ParamList;
  screens: PathConfigMap<ParamList>;
};

// Workaround for React Navigation's PathConfigMap inference limitation.
// TypeScript cannot reverse-infer nested ParamList from NavigatorScreenParams,
// so we explicitly provide it via the generic parameter.
const tabLinkConfig = <T extends {}>(config: PathConfig<T>): any => config;

/**
 * A config's `parse` entries for the query params of a route, read through the schema that describes them
 * (`RouteQueryStructs`), so a number, boolean or enum the app put on an in-app path (`AppPaths`) arrives as the type
 * the screen expects. A value that does not decode leaves the param off, as if it were absent.
 */
const queryParse = (schema: z.ZodType, ...keys: string[]): Record<string, (value?: string | string[]) => unknown> =>
  Object.fromEntries(keys.map(key => [key, queryFieldParser(schema, key)]));

/**
 * Restrict a route's params to UUIDs. The web UI has pages like `/forum/search` and
 * `/seamail/create` beside its `:id` routes. Without this they would open the native screen with
 * the word as its ID, instead of falling through to SiteUILinkScreen.
 */
const uuidPath = (path: string): string => path.replace(/:(\w+)/g, ':$1([0-9a-fA-F-]{36})');

/**
 * The web UI's report pages, `/forum/report/:id` and the like, all open ReportScreen. The first path segment is
 * the kind of content, which `parse` turns into the screen's `contentType`. Not in RouteDefinitions.ts because
 * several paths share one screen and the segment is the screen's param.
 */
const reportContentTypeByPath: Record<string, ReportContentType> = {
  forum: ReportContentType.forum,
  forumpost: ReportContentType.forumPost,
  lfg: ReportContentType.fez,
  'lfg/post': ReportContentType.fezPost,
  photostream: ReportContentType.photostreamImage,
  quartermaster: ReportContentType.quartermasterItem,
  profile: ReportContentType.users,
};

const reportLinkConfig: PathConfig<any> = {
  path: `:contentType(${Object.keys(reportContentTypeByPath).join('|')})/report/:contentID`,
  parse: {
    contentType: (value: string) => reportContentTypeByPath[value],
  },
  stringify: {
    contentType: (value: ReportContentType) =>
      Object.keys(reportContentTypeByPath).find(key => reportContentTypeByPath[key] === value) as string,
  },
};

/**
 * Deep link screens of the Today tab, as written. `splitDestinationLinkScreens` moves each drawer destination's root
 * path out of here into that destination's hidden tab (Layout.md section 7.2), so `/photostream` opens the Photo Stream
 * tab rather than a screen pushed onto Today.
 */
const homeLinkScreens: PathConfigMap<MainStackParamList> = {
  MainScreen: getPath(MainStackComponents.mainScreen),
  HelpIndexScreen: getPath(CommonStackComponents.helpIndexScreen),
  AdminScreen: getPath(CommonStackComponents.adminScreen),
  RegCodeManageScreen: getPath(CommonStackComponents.regCodeManageScreen),
  UserRegCodeScreen: uuidPath(getPath(CommonStackComponents.userRegCodeScreen)),
  HuntManageScreen: getPath(CommonStackComponents.huntManageScreen),
  ShutternautHomeScreen: getPath(CommonStackComponents.shutternautHomeScreen),
  ShutternautManageScreen: getPath(CommonStackComponents.shutternautManageScreen),
  EventFeedbackSelectScreen: getPath(CommonStackComponents.eventFeedbackSelectScreen),
  EventFeedbackFormScreen: {
    // /eventfeedback/form/submitted is the web UI's confirmation page, not an event.
    path: getPath(CommonStackComponents.eventFeedbackFormScreen).replace(
      ':eventUID',
      ':eventUID((?!submitted(?:/|$))[^/]+)',
    ),
  },
  AboutTricordarrScreen: getPath(CommonStackComponents.aboutTricordarrScreen),
  AboutTwitarrScreen: getPath(CommonStackComponents.aboutTwitarrScreen),
  PrivacyScreen: getPath(CommonStackComponents.privacyScreen),
  FaqScreen: getPath(MainStackComponents.faqScreen),
  SiteUIScreen: getPath(CommonStackComponents.siteUIScreen),
  SiteUILinkScreen: '*', // Catch-all wildcard - special case, not in RouteDefinitions
  MainSettingsScreen: {
    screens: {
      SettingsScreen: getPath(SettingsStackScreenComponents.settings),
      PushNotificationSettingsScreen: getPath(SettingsStackScreenComponents.pushNotificationSettings),
      BackgroundConnectionSettingsScreen: getPath(SettingsStackScreenComponents.backgroundConnectionSettings),
      LoginScreen: getPath(SettingsStackScreenComponents.login),
      ChangePasswordScreen: getPath(SettingsStackScreenComponents.changePassword),
      RegisterConductScreen: getPath(SettingsStackScreenComponents.registerConductScreen),
      RegisterScreen: getPath(SettingsStackScreenComponents.registerScreen),
      ChangeUsernameScreen: getPath(SettingsStackScreenComponents.changeUsername),
      CreateAltAccountScreen: getPath(SettingsStackScreenComponents.createAltAccount),
      NotificationLogScreen: getPath(CommonStackComponents.notificationLogScreen),
    },
  },
  UserProfileScreen: uuidPath(getPath(CommonStackComponents.userProfileScreen)),
  UsernameLookupScreen: getPath(CommonStackComponents.usernameLookupScreen),
  UserSelfProfileScreen: getPath(CommonStackComponents.userSelfProfileScreen),
  EditUserProfileScreen: {
    path: getPath(CommonStackComponents.userProfileEditScreen),
    // A moderator's edit of another user's profile.
    alias: ['profile/edit/:userID([0-9a-fA-F-]{36})'],
  },
  ModerateChangeUsernameScreen: uuidPath(getPath(CommonStackComponents.moderateChangeUsernameScreen)),
  UsernameProfileScreen: {
    path: getPath(CommonStackComponents.usernameProfileScreen),
    // The web UI also serves a profile at /profile/:username, beside /profile/edit.
    alias: ['profile/:username((?!edit(?:/|$))[^/]+)'],
  },
  UsersListScreen: {
    // The web UI's blocked users page. The constant segment becomes the list's mode. Favorites has its own screen.
    path: ':mode(blocks)',
    parse: {
      mode: (value: string) => (value === 'blocks' ? 'block' : value),
    },
    stringify: {
      mode: (value: string) => (value === 'block' ? 'blocks' : value),
    },
  },
  UserFavoritesScreen: getPath(CommonStackComponents.userFavoritesScreen),
  MapScreen: getPath(CommonStackComponents.mapScreen),
  // The web UI calls this page /directory.
  UserDirectoryScreen: {
    path: getPath(MainStackComponents.userDirectoryScreen),
    alias: ['directory'],
  },
  MainConductScreen: getPath(MainStackComponents.conductScreen),
  DailyThemesScreen: {
    path: getPath(CommonStackComponents.dailyThemesScreen),
    // The web UI keeps the daily themes under the admin pages.
    alias: ['admin/dailythemes'],
  },
  PhotostreamScreen: getPath(MainStackComponents.photostreamScreen),
  MicroKaraokeListScreen: getPath(MainStackComponents.microKaraokeListScreen),
  PerformerListScreen: getPath(MainStackComponents.performerListScreen),
  PerformerSelfScreen: getPath(CommonStackComponents.performerSelfScreen),
  PerformerScreen: uuidPath(getPath(CommonStackComponents.performerScreen)),
  QuartermasterListScreen: {
    path: getPath(MainStackComponents.quartermasterListScreen),
    alias: ['quartermaster/need', 'quartermaster/owned', 'quartermaster/about'],
    parse: {
      // Query-string values arrive as strings; the Swiftarr query DTO says how to read each.
      category: queryFieldParser(QuartermasterListQuerySchema, 'category'),
      mine: queryFieldParser(QuartermasterListQuerySchema, 'mine'),
    },
  },
  QuartermasterEditScreen: uuidPath(getPath(CommonStackComponents.quartermasterEditScreen)),
  ReportScreen: reportLinkConfig,
  QuartermasterCreateScreen: getPath(CommonStackComponents.quartermasterCreateScreen),
  AlertKeywordsScreen: getPath(CommonStackComponents.alertKeywords),
  MuteKeywordsScreen: getPath(CommonStackComponents.muteKeywords),
  QuartermasterItemScreen: uuidPath(getPath(CommonStackComponents.quartermasterItemScreen)),
  MainTimeZoneScreen: getPath(CommonStackComponents.mainTimeZoneScreen),
  BoardgameListScreen: getPath(MainStackComponents.boardgameListScreen),
  BoardgameRecommendScreen: getPath(MainStackComponents.boardgameRecommendScreen),
  BoardgameCreateLfgScreen: uuidPath(getPath(MainStackComponents.boardgameCreateLfgScreen)),
  BoardgameExpansionsScreen: uuidPath(getPath(MainStackComponents.boardgameExpansionsScreen)),
  HuntListScreen: getPath(MainStackComponents.huntListScreen),
  HuntScreen: uuidPath(getPath(CommonStackComponents.huntScreen)),
  HuntPuzzleScreen: uuidPath(getPath(CommonStackComponents.huntPuzzleScreen)),
  KaraokePerformanceListScreen: getPath(MainStackComponents.karaokePerformanceListScreen),
  KaraokeSearchScreen: getPath(MainStackComponents.karaokeSearchScreen),
  KaraokeFavoritesListScreen: getPath(MainStackComponents.karaokeFavoritesListScreen),
  KaraokeLogPerformanceScreen: getPath(MainStackComponents.karaokeLogPerformanceScreen),
  CommunitySupportHomeScreen: getPath(CommonStackComponents.communitySupportHomeScreen),
  CommunitySupportReportsScreen: getPath(CommonStackComponents.communitySupportReportsScreen),
  CommunitySupportReportScreen: uuidPath(getPath(CommonStackComponents.communitySupportReportScreen)),
  CommunitySupportReportCreateScreen: getPath(CommonStackComponents.communitySupportReportCreateScreen),
  CommunitySupportActionLogScreen: getPath(CommonStackComponents.communitySupportActionLogScreen),
  ModeratorHomeScreen: getPath(CommonStackComponents.moderatorHomeScreen),
  ModeratorReportsScreen: {
    path: 'reports/:closed?',
    parse: {
      closed: (value?: string) => value === 'closed' || value === 'true',
    },
    stringify: {
      closed: (value?: boolean) => (value ? 'closed' : undefined) as string,
    },
  },
  ModeratorLogScreen: getPath(CommonStackComponents.moderatorLogScreen),
  ModeratorGuideScreen: getPath(CommonStackComponents.moderatorGuideScreen),
  ModerateForumPostScreen: getPath(CommonStackComponents.moderateForumPostScreen),
  ModerateForumThreadScreen: getPath(CommonStackComponents.moderateForumThreadScreen),
  ModerateLfgScreen: getPath(CommonStackComponents.moderateLfgScreen),
  ModerateFezPostScreen: getPath(CommonStackComponents.moderateFezPostScreen),
  ModerateProfileScreen: getPath(CommonStackComponents.moderateProfileScreen),
  ModerateUserScreen: getPath(CommonStackComponents.moderateUserScreen),
  ModeratePhotostreamScreen: getPath(CommonStackComponents.moderatePhotostreamScreen),
  ModeratePrivateEventScreen: getPath(CommonStackComponents.moderatePrivateEventScreen),
  ModerateQuartermasterScreen: getPath(CommonStackComponents.moderateQuartermasterScreen),
  ModerateMicroKaraokeSongsScreen: getPath(CommonStackComponents.moderateMicroKaraokeSongsScreen),
  ModerateMicroKaraokeSongScreen: getPath(CommonStackComponents.moderateMicroKaraokeSongScreen),
};

const {home: homeTabLinkScreens, destinations: destinationLinkConfigs} = splitDestinationLinkScreens(homeLinkScreens);

// The destination tabs' stacks differ in their param lists, so their configs are loosely typed like the other tabs'.
const destinationTabLinkConfigs: Record<string, ReturnType<typeof tabLinkConfig>> = destinationLinkConfigs;

/**
 * Route map of all routes necessary for deep linking. initialRouteName's should probably
 * be based on a StackScreenComponent enum value. The actual tabs will vary and should loosely
 * follow the routes that we use in the Swiftarr web UI.
 * The initialRouteName's cannot be undefined or you'll lose initial navigation on link.
 *
 * All paths are sourced from RouteDefinitions.ts via getPath() to ensure consistency.
 */
const deepLinksConf: DeepLinksConfig<RootStackParamList> = {
  screens: {
    OobeStackNavigator: {
      screens: {
        OobeWelcomeScreen: getPath(OobeStackComponents.oobeWelcomeScreen),
      },
    },
    RootContentScreen: {
      screens: {
        HomeTab: tabLinkConfig<MainStackParamList>({
          initialRouteName: MainStackComponents.mainScreen,
          screens: homeTabLinkScreens,
        }),
        ...destinationTabLinkConfigs,
        SeamailTab: tabLinkConfig<ChatStackParamList>({
          initialRouteName: ChatStackScreenComponents.seamailListScreen,
          screens: {
            SeamailListScreen: {
              path: getPath(ChatStackScreenComponents.seamailListScreen),
              // The web UI's pages for the seamail of a privileged account. The constant segment names the account.
              alias: [':asPrivilegedUser(moderator|communitysupport)/seamail'],
              parse: {
                asPrivilegedUser: (value: string) => (value === 'communitysupport' ? 'CommunitySupport' : value),
              },
            },
            SeamailCreateScreen: getPath(CommonStackComponents.seamailCreateScreen),
            SeamailSearchScreen: getPath(ChatStackScreenComponents.seamailSearchScreen),
            SeamailEditScreen: uuidPath(getPath(CommonStackComponents.seamailEditScreen)),
            SeamailChatScreen: {
              path: uuidPath(getPath(CommonStackComponents.seamailChatScreen)),
              parse: queryParse(SeamailChatQuerySchema, 'initialReadCount', 'asPrivilegedUser'),
            },
            PrivateEventChatScreen: {
              path: uuidPath(getPath(CommonStackComponents.privateEventChatScreen)),
              parse: queryParse(ChatQuerySchema, 'initialReadCount'),
            },
            KrakenTalkReceiveScreen: getPath(ChatStackScreenComponents.krakenTalkReceiveScreen),
          },
        }),
        LfgTab: tabLinkConfig<LfgStackParamList>({
          initialRouteName: LfgStackComponents.lfgListScreen,
          screens: {
            LfgListScreen: {
              path: 'lfg/:endpoint(all|open|joined|owned|former)?',
              parse: {
                endpoint: (value?: string) => {
                  // Default to 'all' when no endpoint in URL. 'open' is the old name for the Find list,
                  // which is now part of 'all'; keep it so existing links still land on the list.
                  if (!value || value === '' || value === 'open') return 'all';
                  // The web UI calls the list of LFGs you created "owned"; the app's endpoint is 'owner'.
                  if (value === 'owned') return 'owner';
                  return value;
                },
                ...queryParse(LfgListQuerySchema, 'onlyNew', 'cruiseDay'),
              },
              stringify: {
                endpoint: (value: string) => {
                  // /lfg maps to 'all', others include endpoint in URL. 'owner' is /lfg/owned on the web.
                  if (value === 'owner') return 'owned';
                  return (value === 'all' ? undefined : value) as string;
                },
              },
            },
            LfgCreateScreen: {
              path: getPath(LfgStackComponents.lfgCreateScreen),
              parse: queryParse(LfgCreateQuerySchema, 'cruiseDay', 'fezType', 'maxCapacity'),
            },
            LfgScreen: uuidPath(getPath(CommonStackComponents.lfgScreen)),
            LfgChatScreen: {
              path: uuidPath(getPath(CommonStackComponents.lfgChatScreen)),
              parse: queryParse(ChatQuerySchema, 'initialReadCount'),
            },
            LfgHelpScreen: getPath(CommonStackComponents.lfgHelpScreen),
            LfgEditScreen: {
              path: uuidPath(getPath(CommonStackComponents.lfgEditScreen)),
              // The web UI serves the same edit page at /lfg/:id/edit.
              alias: ['lfg/:fezID([0-9a-fA-F-]{36})/edit'],
              parse: queryParse(ModerateIntentQuerySchema, 'intent'),
            },
            LfgParticipationScreen: uuidPath(getPath(CommonStackComponents.lfgParticipationScreen)),
          },
        }),
        ScheduleTab: tabLinkConfig<ScheduleStackParamList>({
          initialRouteName: CommonStackComponents.scheduleDayScreen,
          screens: {
            ScheduleDayScreen: getPath(CommonStackComponents.scheduleDayScreen),
            EventScreen: uuidPath(getPath(CommonStackComponents.eventScreen)),
            PersonalEventCreateScreen: getPath(CommonStackComponents.personalEventCreateScreen),
            PersonalEventEditScreen: uuidPath(getPath(CommonStackComponents.personalEventEditScreen)),
            PersonalEventScreen: uuidPath(getPath(CommonStackComponents.personalEventScreen)),
            ScheduleDayPlannerScreen: getPath(CommonStackComponents.scheduleDayPlannerScreen),
            ShutternautCalendarScreen: getPath(CommonStackComponents.shutternautCalendarScreen),
            ShutternautReportScreen: getPath(CommonStackComponents.shutternautReportScreen),
          },
        }),
        ForumsTab: tabLinkConfig<ForumStackParamList>({
          initialRouteName: ForumStackComponents.forumCategoriesScreen,
          screens: {
            ForumCategoriesScreen: getPath(ForumStackComponents.forumCategoriesScreen),
            ForumCategoryScreen: uuidPath(getPath(CommonStackComponents.forumCategoryScreen)),
            ForumPostMentionScreen: {
              path: getPath(CommonStackComponents.forumPostMentionScreen),
              parse: queryParse(ElevationQuerySchema, 'asPrivilegedUser'),
            },
            ForumThreadCreateScreen: uuidPath(getPath(CommonStackComponents.forumThreadCreateScreen)),
            ForumThreadSearchScreen: getPath(CommonStackComponents.forumThreadSearchScreen),
            ForumThreadEditScreen: {
              path: uuidPath(getPath(CommonStackComponents.forumThreadEditScreen)),
              parse: queryParse(ModerateIntentQuerySchema, 'intent'),
            },
            ForumPostEditScreen: {
              // Post IDs are numbers.
              path: getPath(CommonStackComponents.forumPostEditScreen).replace(':postID', ':postID([0-9]+)'),
              parse: queryParse(ModerateIntentQuerySchema, 'intent'),
            },
            ForumFavoritesScreen: getPath(ForumStackComponents.forumFavoritesScreen),
            ForumMutesScreen: getPath(ForumStackComponents.forumMutesScreen),
            ForumOwnedScreen: getPath(ForumStackComponents.forumOwnedScreen),
            ForumRecentScreen: getPath(ForumStackComponents.forumRecentScreen),
            ForumUnreadScreen: getPath(ForumStackComponents.forumUnreadScreen),
            ForumPostSearchScreen: getPath(CommonStackComponents.forumPostSearchScreen),
            ForumPostFavoriteScreen: getPath(ForumStackComponents.forumPostFavoriteScreen),
            ForumPostSelfScreen: getPath(ForumStackComponents.forumPostSelfScreen),
            ForumThreadScreen: {
              path: uuidPath(getPath(CommonStackComponents.forumThreadScreen)),
              parse: queryParse(ForumThreadQuerySchema, 'initialReadCount', 'initialPostCount', 'asPrivilegedUser'),
            },
            ForumThreadPostScreen: {
              path: getPath(CommonStackComponents.forumThreadPostScreen),
              parse: queryParse(ForumThreadPostQuerySchema, 'asPrivilegedUser'),
            },
          },
        }),
      },
    },
    LighterScreen: getPath(RootStackComponents.lighterScreen),
  },
};

/**
 * This is the actual Linking object that we export and include in App.tsx.
 * https://developer.android.com/training/app-links
 * NavigationProvider extends `filter` with the checks that depend on the session.
 */
export const navigationLinking: LinkingOptions<RootStackParamList> = {
  prefixes: [appLinkPrefix, ...universalLinkHosts.map(host => `https://${host}`)],
  filter: url => !url.includes('expo-development-client'),
  config: deepLinksConf,
};
