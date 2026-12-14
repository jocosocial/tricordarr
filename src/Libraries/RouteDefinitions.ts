import type {z} from 'zod';

import {decodeQueryField, splitQueryString} from '#src/Libraries/Network/QueryDecoding';
import {ChatStackScreenComponents} from '#src/Navigation/Stacks/Chat/ChatStackComponents';
import {CommonStackComponents} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {ForumStackComponents} from '#src/Navigation/Stacks/Forum/ForumStackComponents';
import {LfgStackComponents} from '#src/Navigation/Stacks/Lfg/LfgStackComponents';
import {MainStackComponents} from '#src/Navigation/Stacks/Main/MainStackComponents';
import {OobeStackComponents} from '#src/Navigation/Stacks/Oobe/OobeStackComponents';
import {RootStackComponents} from '#src/Navigation/Stacks/Root/RootStackComponents';
import {SettingsStackScreenComponents} from '#src/Navigation/Stacks/Settings/SettingsStackComponents';
import {QuartermasterListQuerySchema} from '#src/Structs/QueryStructs';

/**
 * Unified route definition used for both deep linking config and URL parsing.
 */
export interface RouteDefinition {
  /** The screen component name (from stack component enums) */
  screen: string;
  /** The URL path pattern, e.g., 'forum/:forumID' */
  path: string;
  /**
   * Schema of the Swiftarr query DTO this route's query string follows. When set, `parseDeepLinkUrl`
   * decodes the query through it (typed, strict) instead of guessing each value's type.
   */
  query?: z.ZodType;
}

/**
 * All routes in the app. Used as the single source of truth for path patterns.
 * Order matters for URL parsing - more specific routes should come first.
 */
export const allRoutes: RouteDefinition[] = [
  // ==================== Root Routes ====================
  {screen: OobeStackComponents.oobeWelcomeScreen, path: 'oobe'},
  {screen: RootStackComponents.lighterScreen, path: 'lighter'},

  // ==================== Home Tab Routes ====================
  {screen: MainStackComponents.mainScreen, path: 'home'},
  {screen: CommonStackComponents.helpIndexScreen, path: 'help'},
  {screen: CommonStackComponents.adminScreen, path: 'admin'},
  {screen: CommonStackComponents.regCodeManageScreen, path: 'admin/regcodes'},
  {screen: CommonStackComponents.userRegCodeScreen, path: 'admin/regcodes/showuser/:userID'},
  {screen: CommonStackComponents.huntManageScreen, path: 'admin/hunts'},
  {screen: CommonStackComponents.shutternautHomeScreen, path: 'shutternauts'},
  {screen: CommonStackComponents.shutternautManageScreen, path: 'userrole/shutternaut/manage'},
  {screen: CommonStackComponents.aboutTricordarrScreen, path: 'about-app'},
  {screen: CommonStackComponents.aboutTwitarrScreen, path: 'about'},
  {screen: CommonStackComponents.privacyScreen, path: 'privacy'},
  {screen: MainStackComponents.faqScreen, path: 'faq'},
  {screen: CommonStackComponents.siteUIScreen, path: 'twitarrtab/:timestamp?/:resource?/:id?/:action?'},
  {screen: MainStackComponents.userDirectoryScreen, path: 'users'},
  {screen: MainStackComponents.conductScreen, path: 'codeOfConduct'},
  {screen: CommonStackComponents.dailyThemesScreen, path: 'dailyThemes'},
  {screen: MainStackComponents.photostreamScreen, path: 'photostream'},
  {screen: MainStackComponents.microKaraokeListScreen, path: 'microkaraoke'},
  {screen: MainStackComponents.karaokePerformanceListScreen, path: 'karaoke'},
  {screen: MainStackComponents.karaokeSearchScreen, path: 'karaoke/search'},
  {screen: MainStackComponents.karaokeFavoritesListScreen, path: 'karaoke/favorites'},
  {screen: MainStackComponents.karaokeLogPerformanceScreen, path: 'karaoke/logperformance/:songID'},
  {screen: MainStackComponents.performerListScreen, path: 'performers'},
  {screen: CommonStackComponents.performerSelfScreen, path: 'performer/shadow/self'},
  {screen: CommonStackComponents.performerScreen, path: 'performer/:id'},
  {screen: MainStackComponents.quartermasterListScreen, path: 'quartermaster', query: QuartermasterListQuerySchema},
  // The website's Need / Owned / About pages. They open the board; category and mine can be
  // requested with query params (quartermaster?category=need&mine=true).
  {
    screen: MainStackComponents.quartermasterListScreen,
    path: 'quartermaster/need',
    query: QuartermasterListQuerySchema,
  },
  {
    screen: MainStackComponents.quartermasterListScreen,
    path: 'quartermaster/owned',
    query: QuartermasterListQuerySchema,
  },
  {
    screen: MainStackComponents.quartermasterListScreen,
    path: 'quartermaster/about',
    query: QuartermasterListQuerySchema,
  },
  {screen: CommonStackComponents.quartermasterCreateScreen, path: 'quartermaster/create'},
  {screen: CommonStackComponents.quartermasterEditScreen, path: 'quartermaster/:itemID/edit'},
  {screen: CommonStackComponents.quartermasterItemScreen, path: 'quartermaster/:itemID'},
  {screen: CommonStackComponents.alertKeywords, path: 'alertwords'},
  {screen: CommonStackComponents.muteKeywords, path: 'mutewords'},
  {screen: CommonStackComponents.mainTimeZoneScreen, path: 'time'},
  {screen: MainStackComponents.boardgameListScreen, path: 'boardgames'},
  {screen: MainStackComponents.boardgameRecommendScreen, path: 'boardgames/guide'},
  {screen: MainStackComponents.boardgameExpansionsScreen, path: 'boardgames/:boardgameID/expansions'},
  {screen: MainStackComponents.boardgameCreateLfgScreen, path: 'boardgames/:boardgameID/createfez'},
  {screen: CommonStackComponents.notificationLogScreen, path: 'notifications'},
  {screen: MainStackComponents.huntListScreen, path: 'hunts'},
  {screen: CommonStackComponents.huntScreen, path: 'hunt/:huntID'},
  {screen: CommonStackComponents.huntPuzzleScreen, path: 'puzzle/:puzzleID'},
  {screen: CommonStackComponents.userSelfProfileScreen, path: 'profile'},
  {screen: CommonStackComponents.userProfileEditScreen, path: 'profile/edit'},
  {screen: CommonStackComponents.userProfileEditScreen, path: 'profile/edit/:userID'},
  {screen: CommonStackComponents.moderateChangeUsernameScreen, path: 'profile/username/edit/:userID'},
  {screen: SettingsStackScreenComponents.changeUsername, path: 'profile/username/edit'},

  // ==================== Settings Routes ====================
  {screen: SettingsStackScreenComponents.settings, path: 'settings'},
  {screen: SettingsStackScreenComponents.pushNotificationSettings, path: 'settings/pushnotifications'},
  {
    screen: SettingsStackScreenComponents.backgroundConnectionSettings,
    path: 'settings/backgroundconnection',
  },
  {screen: SettingsStackScreenComponents.login, path: 'login'},
  // The web UI's account pages, opened in the Settings stack rather than the setup flow, so they act on the
  // active session's server.
  {screen: CommonStackComponents.usernameLookupScreen, path: 'forgotUsername'},
  {screen: SettingsStackScreenComponents.changePassword, path: 'resetPassword'},
  {screen: SettingsStackScreenComponents.registerConductScreen, path: 'conductAgree'},
  {screen: SettingsStackScreenComponents.registerScreen, path: 'createAccount'},
  {screen: SettingsStackScreenComponents.createAltAccount, path: 'createAltAccount'},

  // ==================== User Routes ====================
  {screen: CommonStackComponents.userProfileScreen, path: 'user/:userID'},
  {screen: CommonStackComponents.usernameProfileScreen, path: 'username/:username'},
  {screen: CommonStackComponents.userFavoritesScreen, path: 'favorites'},
  {screen: CommonStackComponents.mapScreen, path: 'map/:deckNumber?'},

  // ==================== Seamail Tab Routes ====================
  {screen: ChatStackScreenComponents.seamailListScreen, path: 'seamail'},
  {screen: CommonStackComponents.seamailCreateScreen, path: 'seamail/create'},
  {screen: ChatStackScreenComponents.seamailSearchScreen, path: 'seamail/search'},
  {screen: CommonStackComponents.seamailEditScreen, path: 'seamail/:fezID/edit'},
  {screen: CommonStackComponents.seamailChatScreen, path: 'seamail/:fezID'},
  {screen: CommonStackComponents.privateEventChatScreen, path: 'privateevent/:fezID/chat'},
  {
    screen: ChatStackScreenComponents.krakenTalkReceiveScreen,
    path: 'phonecall/:callID/from/:callerUserID/:callerUsername',
  },

  // ==================== LFG Tab Routes ====================
  {screen: LfgStackComponents.lfgListScreen, path: 'lfg/:endpoint?'},
  {screen: LfgStackComponents.lfgCreateScreen, path: 'lfg/create'},
  {screen: CommonStackComponents.lfgChatScreen, path: 'lfg/:fezID/chat'},
  {screen: CommonStackComponents.lfgEditScreen, path: 'lfg/:fezID/update'},
  {screen: CommonStackComponents.lfgParticipationScreen, path: 'lfg/:fezID/members'},
  {screen: CommonStackComponents.lfgHelpScreen, path: 'lfg/faq'},
  {screen: CommonStackComponents.lfgScreen, path: 'lfg/:fezID'},

  // ==================== Schedule Tab Routes ====================
  {screen: CommonStackComponents.scheduleDayScreen, path: 'events'},
  {screen: CommonStackComponents.shutternautReportScreen, path: 'events/photographerreport'},
  {screen: CommonStackComponents.eventScreen, path: 'events/:eventID'},
  {screen: CommonStackComponents.scheduleDayPlannerScreen, path: 'dayplanner'},
  {screen: CommonStackComponents.shutternautCalendarScreen, path: 'dayplanner/shutternauts'},
  {screen: CommonStackComponents.personalEventScreen, path: 'privateevent/:eventID'},
  {screen: CommonStackComponents.personalEventEditScreen, path: 'privateevent/:fezID/update'},
  {screen: CommonStackComponents.eventFeedbackFormScreen, path: 'eventfeedback/form/:eventUID'},
  {screen: CommonStackComponents.eventFeedbackSelectScreen, path: 'eventfeedback'},
  {screen: CommonStackComponents.personalEventCreateScreen, path: 'privateevent/create'},

  // ==================== Forum Tab Routes ====================
  {screen: ForumStackComponents.forumCategoriesScreen, path: 'forums'},
  {screen: CommonStackComponents.forumCategoryScreen, path: 'forums/:categoryID'},
  {screen: CommonStackComponents.forumPostMentionScreen, path: 'forumpost/mentions'},
  {screen: CommonStackComponents.forumThreadCreateScreen, path: 'forums/:categoryId/createForum'},
  {screen: CommonStackComponents.forumThreadSearchScreen, path: 'forum/search'},
  {screen: CommonStackComponents.forumThreadEditScreen, path: 'forum/:forumID/edit'},
  {screen: CommonStackComponents.forumPostEditScreen, path: 'forumpost/edit/:postID'},
  {screen: ForumStackComponents.forumFavoritesScreen, path: 'forum/favorites'},
  {screen: ForumStackComponents.forumMutesScreen, path: 'forum/mutes'},
  {screen: ForumStackComponents.forumOwnedScreen, path: 'forum/owned'},
  {screen: ForumStackComponents.forumRecentScreen, path: 'forum/recent'},
  {screen: ForumStackComponents.forumUnreadScreen, path: 'forum/unread'},
  {screen: CommonStackComponents.forumPostSearchScreen, path: 'forumpost/search'},
  {screen: ForumStackComponents.forumPostFavoriteScreen, path: 'forumpost/favorite'},
  {screen: ForumStackComponents.forumPostSelfScreen, path: 'forumpost/owned'},
  {screen: CommonStackComponents.forumThreadPostScreen, path: 'forum/containingpost/:postID'},
  {screen: CommonStackComponents.forumThreadScreen, path: 'forum/:forumID'},

  // ==================== Community Support Routes ====================
  {screen: CommonStackComponents.communitySupportReportCreateScreen, path: 'communitysupport/newreport'},
  {screen: CommonStackComponents.communitySupportReportsScreen, path: 'communitysupport/reports'},
  {screen: CommonStackComponents.communitySupportReportScreen, path: 'communitysupport/report/:reportID'},
  {screen: CommonStackComponents.communitySupportActionLogScreen, path: 'communitysupport/log'},
  {screen: CommonStackComponents.communitySupportHomeScreen, path: 'communitysupport'},

  // ==================== Moderator Routes ====================
  {screen: CommonStackComponents.moderateMicroKaraokeSongScreen, path: 'moderate/microkaraoke/song/:id'},
  {screen: CommonStackComponents.moderateMicroKaraokeSongsScreen, path: 'moderate/microkaraoke'},
  {screen: CommonStackComponents.moderateForumPostScreen, path: 'moderate/forumpost/:id'},
  {screen: CommonStackComponents.moderateForumThreadScreen, path: 'moderate/forum/:id'},
  {screen: CommonStackComponents.moderateFezPostScreen, path: 'moderate/fezpost/:id'},
  {screen: CommonStackComponents.moderateLfgScreen, path: 'moderate/lfg/:id'},
  {screen: CommonStackComponents.moderateProfileScreen, path: 'moderate/userprofile/:id'},
  {screen: CommonStackComponents.moderateUserScreen, path: 'moderate/user/:id'},
  {screen: CommonStackComponents.moderatePhotostreamScreen, path: 'moderate/photostream/:id'},
  {screen: CommonStackComponents.moderatePrivateEventScreen, path: 'moderate/personalevent/:id'},
  {screen: CommonStackComponents.moderateQuartermasterScreen, path: 'moderate/quartermaster/:id'},
  {screen: CommonStackComponents.moderatorLogScreen, path: 'moderator/log'},
  {screen: CommonStackComponents.moderatorGuideScreen, path: 'moderator/guide'},
  {screen: CommonStackComponents.moderatorReportsScreen, path: 'reports/:closed?'},
  {screen: CommonStackComponents.moderatorHomeScreen, path: 'moderator'},
];

/**
 * Routes that support push navigation from anywhere in the app.
 * These are CommonStackComponents that are available in all content stacks.
 * Subset of allRoutes used for in-app link handling.
 */
export const pushableRoutes: RouteDefinition[] = allRoutes.filter(route =>
  [
    // Forum routes
    CommonStackComponents.forumThreadPostScreen,
    CommonStackComponents.forumThreadScreen,
    CommonStackComponents.forumPostMentionScreen,
    CommonStackComponents.forumThreadCreateScreen,
    CommonStackComponents.forumThreadSearchScreen,
    CommonStackComponents.forumThreadEditScreen,
    CommonStackComponents.forumPostEditScreen,
    CommonStackComponents.forumPostSearchScreen,
    // Event routes
    CommonStackComponents.eventScreen,
    CommonStackComponents.personalEventScreen,
    CommonStackComponents.personalEventCreateScreen,
    CommonStackComponents.personalEventEditScreen,
    CommonStackComponents.eventFeedbackSelectScreen,
    CommonStackComponents.eventFeedbackFormScreen,
    CommonStackComponents.shutternautCalendarScreen,
    CommonStackComponents.shutternautReportScreen,
    CommonStackComponents.shutternautHomeScreen,
    CommonStackComponents.shutternautManageScreen,
    CommonStackComponents.scheduleDayPlannerScreen,
    // LFG routes
    CommonStackComponents.lfgChatScreen,
    CommonStackComponents.lfgScreen,
    CommonStackComponents.lfgEditScreen,
    CommonStackComponents.lfgParticipationScreen,
    // Seamail routes
    CommonStackComponents.seamailChatScreen,
    CommonStackComponents.privateEventChatScreen,
    CommonStackComponents.seamailCreateScreen,
    CommonStackComponents.seamailEditScreen,
    // User routes
    CommonStackComponents.userProfileScreen,
    CommonStackComponents.usernameLookupScreen,
    CommonStackComponents.userProfileEditScreen,
    CommonStackComponents.moderateChangeUsernameScreen,
    CommonStackComponents.usernameProfileScreen,
    CommonStackComponents.mapScreen,
    // Performer routes
    CommonStackComponents.performerScreen,
    CommonStackComponents.performerSelfScreen,
    // Quartermastarr routes
    CommonStackComponents.quartermasterItemScreen,
    CommonStackComponents.quartermasterCreateScreen,
    CommonStackComponents.quartermasterEditScreen,
    CommonStackComponents.alertKeywords,
    CommonStackComponents.muteKeywords,
    // Community Support routes
    CommonStackComponents.communitySupportHomeScreen,
    CommonStackComponents.communitySupportReportsScreen,
    CommonStackComponents.communitySupportReportScreen,
    CommonStackComponents.communitySupportReportCreateScreen,
    CommonStackComponents.communitySupportActionLogScreen,
    // Hunt routes
    CommonStackComponents.huntScreen,
    CommonStackComponents.huntPuzzleScreen,
    // Admin routes
    CommonStackComponents.regCodeManageScreen,
    CommonStackComponents.userRegCodeScreen,
    CommonStackComponents.huntManageScreen,
    // Info routes
    CommonStackComponents.privacyScreen,
    // Moderator routes
    CommonStackComponents.moderatorHomeScreen,
    CommonStackComponents.moderatorReportsScreen,
    CommonStackComponents.moderatorLogScreen,
    CommonStackComponents.moderatorGuideScreen,
    CommonStackComponents.moderateForumPostScreen,
    CommonStackComponents.moderateForumThreadScreen,
    CommonStackComponents.moderateLfgScreen,
    CommonStackComponents.moderateFezPostScreen,
    CommonStackComponents.moderateProfileScreen,
    CommonStackComponents.moderateUserScreen,
    CommonStackComponents.moderatePhotostreamScreen,
    CommonStackComponents.moderatePrivateEventScreen,
    CommonStackComponents.moderateQuartermasterScreen,
    CommonStackComponents.moderateMicroKaraokeSongsScreen,
    CommonStackComponents.moderateMicroKaraokeSongScreen,
  ].includes(route.screen as CommonStackComponents),
);

/**
 * Get the path pattern for a screen.
 * Throws if the screen is not found (to catch misconfigurations early).
 */
export const getPath = (screen: string): string => {
  const route = allRoutes.find(r => r.screen === screen);
  if (!route) {
    throw new Error(`[RouteDefinitions.ts] Screen "${screen}" not found in allRoutes.`);
  }
  return route.path;
};

/**
 * Extract parameter names from a path pattern.
 * e.g., 'forum/:forumID' -> ['forumID']
 * e.g., 'lfg/:fezID/chat' -> ['fezID']
 * e.g., 'map/:deckNumber?' -> ['deckNumber']
 */
export const extractParamNames = (path: string): string[] => {
  const matches = path.match(/:[^/?]+/g) || [];
  return matches.map(m => m.replace(/^:/, '').replace(/\?$/, ''));
};

/**
 * Convert a path pattern to a regex for URL matching.
 * e.g., 'forum/:forumID' -> /^forum\/([^/]+)$/
 * e.g., 'map/:deckNumber?' -> /^map(?:\/([^/]+))?$/
 */
export const pathToRegex = (path: string): RegExp => {
  let regexStr = path;

  // Handle optional parameters (e.g., :deckNumber?). Consume the slash before the
  // param so `map/:deckNumber?` matches both `map` and `map/3`.
  regexStr = regexStr.replace(/\/:([^/?]+)\?/g, '(?:/([^/]+))?');

  // Handle required parameters (e.g., :forumID)
  regexStr = regexStr.replace(/:([^/]+)/g, '([^/]+)');

  // Escape forward slashes (but not those in non-capturing groups we just added)
  // Split by the optional groups, escape slashes in each part, rejoin
  const parts = regexStr.split(/(\(\?:[^)]+\)\?)/);
  regexStr = parts
    .map((part, i) => {
      // Odd indices are our optional groups, don't escape those
      if (i % 2 === 1) {
        return part;
      }
      return part.replace(/\//g, '\\/');
    })
    .join('');

  return new RegExp(`^${regexStr}$`);
};

/**
 * Find a route definition by screen name.
 */
export const findRouteByScreen = (screen: string): RouteDefinition | undefined => {
  return allRoutes.find(r => r.screen === screen);
};

/**
 * Find a route definition by path pattern.
 */
export const findRouteByPath = (path: string): RouteDefinition | undefined => {
  return allRoutes.find(r => r.path === path);
};

interface ParsedRoute {
  screen: string;
  params?: Record<string, string | number | boolean>;
}

/**
 * Check if a path pattern contains any path parameters (e.g., :param).
 */
const hasPathParams = (path: string): boolean => {
  return /:[^/?]+/.test(path);
};

/**
 * Pre-computed route matchers for literal routes (no path parameters).
 * These are checked first to ensure literal paths like 'lfg/joined' match before
 * parameterized patterns like 'lfg/:fezID'.
 * Generated from allRoutes to include all literal routes, not just pushable ones.
 */
const literalRouteMatchers = allRoutes
  .filter(route => !hasPathParams(route.path))
  .map(route => ({
    screen: route.screen,
    pattern: pathToRegex(route.path),
    paramNames: extractParamNames(route.path),
    query: route.query,
  }));

/**
 * Pre-computed route matchers for parameterized routes.
 * Generated from the pushable route definitions (routes that support push navigation).
 */
const routeMatchers = pushableRoutes.map(route => ({
  screen: route.screen,
  pattern: pathToRegex(route.path),
  paramNames: extractParamNames(route.path),
  query: route.query,
}));

/**
 * Convert a query string value to appropriate type (boolean, number, or string).
 */
const convertQueryValue = (value: string): string | number | boolean => {
  // Convert "true" or "false" to boolean
  if (value === 'true') {
    return true;
  }
  if (value === 'false') {
    return false;
  }
  // Try to convert to number if it's a valid number string
  const numValue = Number(value);
  if (!isNaN(numValue) && isFinite(numValue) && value.trim() !== '') {
    return numValue;
  }
  // Return as string
  return value;
};

/**
 * Parse query string parameters from a URL path.
 *
 * With a `schema` (the route's Swiftarr query DTO), each key it declares is decoded to its typed
 * value, and one that can't be read as that type is dropped, as the route would have rejected it.
 * Any other key has its type guessed from the text.
 */
const parseQueryParams = (queryString: string, schema?: z.ZodType): Record<string, string | number | boolean> => {
  const params: Record<string, string | number | boolean> = {};
  if (!queryString) {
    return params;
  }

  for (const [key, raw] of Object.entries(splitQueryString(queryString))) {
    if (raw === undefined) {
      continue;
    }
    if (schema && isDeclaredQueryKey(schema, key)) {
      try {
        params[key] = decodeQueryField(schema, key, raw) as string | number | boolean;
      } catch {
        // Malformed for its declared type: leave it out.
      }
    } else {
      params[key] = convertQueryValue(Array.isArray(raw) ? raw[raw.length - 1] : raw);
    }
  }
  return params;
};

/**
 * Whether a query DTO schema declares `key` among its fields.
 */
const isDeclaredQueryKey = (schema: z.ZodType, key: string): boolean => {
  const shape = (schema as unknown as {_zod: {def: {shape?: Record<string, unknown>}}})._zod.def.shape;
  return !!shape && key in shape;
};

/**
 * Parse a deep link URL path into a screen name and params.
 * Returns undefined if no matching route is found.
 *
 * @param urlPath - The path portion of the URL (without the scheme), e.g., "forum/abc123" or "seamail?onlyNew=true"
 */
export const parseDeepLinkUrl = (urlPath: string): ParsedRoute | undefined => {
  // Remove leading slash if present
  const pathWithQuery = urlPath.startsWith('/') ? urlPath.substring(1) : urlPath;

  // Split path and query string
  const [path, queryString] = pathWithQuery.split('?');
  const cleanPath = path;

  // Helper function to match a route and return parsed result
  const tryMatch = (matcher: {
    screen: string;
    pattern: RegExp;
    paramNames: string[];
    query?: z.ZodType;
  }): ParsedRoute | undefined => {
    const match = cleanPath.match(matcher.pattern);
    if (match) {
      const queryParams = queryString ? parseQueryParams(queryString, matcher.query) : {};
      const params: Record<string, string | number | boolean> = {};
      // Extract path parameters
      matcher.paramNames.forEach((paramName, index) => {
        const value = match[index + 1];
        if (value !== undefined) {
          params[paramName] = value;
        }
      });

      // Merge query parameters (query params override path params if there's a conflict)
      Object.assign(params, queryParams);

      return {
        screen: matcher.screen,
        params: Object.keys(params).length > 0 ? params : undefined,
      };
    }
    return undefined;
  };

  // Check literal routes first (e.g., 'lfg/joined', 'lfg/faq')
  // This ensures literal paths match before parameterized patterns
  for (const matcher of literalRouteMatchers) {
    const result = tryMatch(matcher);
    if (result) {
      return result;
    }
  }

  // Fall back to parameterized routes from pushableRoutes
  for (const matcher of routeMatchers) {
    const result = tryMatch(matcher);
    if (result) {
      return result;
    }
  }

  return undefined;
};
