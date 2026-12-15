import {FezType} from '#src/Enums/FezType';
import {FezTypeHelpers} from '#src/Helpers/Enums/FezTypeHelpers';
import {getPath, getPathStringify} from '#src/Libraries/RouteDefinitions';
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
  LfgCreateQuery,
  LfgListQuery,
  SeamailChatQuery,
} from '#src/Navigation/RouteParams/LfgRouteParams';
import type {ScreenName, ScreenParams} from '#src/Navigation/RouteTable/RouteTypes';
import type {FezData} from '#src/Structs/ControllerStructs';
import type {LfgListEndpoint} from '#src/Types';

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

  // Settings. A page opens in the Settings destination's tab with the Settings root beneath it, from any tab.
  settings: () => buildPath('SettingsScreen'),
  /** The login form, optionally pre-filled with a server and username (sign a revoked account back in). */
  login: (query?: {serverUrl?: string; username?: string}) => buildPath('LoginScreen', query),
  /** The Code of Conduct agreement that starts creating an account. */
  registerConduct: () => buildPath('RegisterConductScreen'),
  accountManagement: () => buildPath('AccountManagementScreen'),
  accountsSettings: () => buildPath('AccountsSettingsScreen'),
  backgroundConnectionSettings: () => buildPath('BackgroundConnectionSettingsScreen'),
  pushNotificationSettings: () => buildPath('PushNotificationSettingsScreen'),
};
