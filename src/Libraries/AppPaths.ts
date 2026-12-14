import {FezType} from '#src/Enums/FezType';
import {FezTypeHelpers} from '#src/Helpers/Enums/FezTypeHelpers';
import {getPath} from '#src/Libraries/RouteDefinitions';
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
import {CommonStackComponents} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {ForumStackComponents} from '#src/Navigation/Stacks/Forum/ForumStackComponents';
import {LfgStackComponents} from '#src/Navigation/Stacks/Lfg/LfgStackComponents';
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
 * The path of a screen for its params: the ones that are part of the pattern fill it, the rest go on the query.
 */
const screenPath = (
  screen: string,
  pathParams: Record<string, string | number | undefined>,
  query?: PathQuery,
): string => withQuery(fillPath(screen, pathParams), query);

/**
 * The path segment of an LFG list endpoint, which is the web UI's name for it: the default list has none and the
 * user's own LFGs are `owned` (the linking config's `stringify` for `endpoint`).
 */
const lfgEndpointSegment = (endpoint?: LfgListEndpoint): string | undefined => {
  if (endpoint === undefined || endpoint === 'all') {
    return undefined;
  }
  return endpoint === 'owner' ? 'owned' : endpoint;
};

/**
 * The paths of the app's screens, typed per screen, so a call site names a screen and its params and never
 * concatenates a string. Every path comes from the route table, so it is written once and a link from outside the
 * app, `resolveInAppLink` and a builder here agree on it. Hand one to `useOpenPath` (or `openPath` outside a
 * component); a unit test resolves each back to its screen and params.
 *
 * Params that are not part of a path go on its query. They are limited to ones a URL can carry: IDs and other
 * strings, numbers, booleans and enum values, which the linking config reads back to the type the screen expects.
 * One-time effects (`scrollToTopIntent`, an `intent` that carries a timestamp) are not here; they are not part of
 * where a screen is.
 */
export const AppPaths = {
  // Forum
  forumCategories: () => fillPath(ForumStackComponents.forumCategoriesScreen),
  forumCategory: (categoryID: string) => screenPath(CommonStackComponents.forumCategoryScreen, {categoryID}),
  forumThread: (forumID: string, query?: ForumThreadQuery) =>
    screenPath(CommonStackComponents.forumThreadScreen, {forumID}, query),
  /** A thread opened at one post, which is selected by `postID`. */
  forumThreadPost: (postID: string | number, query?: ForumThreadPostQuery) =>
    screenPath(CommonStackComponents.forumThreadPostScreen, {postID}, query),
  /** The new thread form of a category. */
  forumThreadCreate: (categoryID: string) =>
    screenPath(CommonStackComponents.forumThreadCreateScreen, {categoryId: categoryID}),
  forumThreadEdit: (forumID: string, query?: ModerateIntentQuery) =>
    screenPath(CommonStackComponents.forumThreadEditScreen, {forumID}, query),
  forumPostEdit: (postID: string | number, query?: ModerateIntentQuery) =>
    screenPath(CommonStackComponents.forumPostEditScreen, {postID}, query),
  forumThreadSearch: (query?: ForumThreadSearchQuery) =>
    screenPath(CommonStackComponents.forumThreadSearchScreen, {}, query),
  forumPostSearch: (query?: ForumPostSearchQuery) => screenPath(CommonStackComponents.forumPostSearchScreen, {}, query),
  /** The posts that mention the user, or the privileged account in `asPrivilegedUser`. */
  forumPostMentions: (query?: ElevationQuery) => screenPath(CommonStackComponents.forumPostMentionScreen, {}, query),
  forumFavorites: (query?: ForumRelationQuery) => screenPath(ForumStackComponents.forumFavoritesScreen, {}, query),
  forumMutes: (query?: ForumRelationQuery) => screenPath(ForumStackComponents.forumMutesScreen, {}, query),
  forumOwned: (query?: ForumRelationQuery) => screenPath(ForumStackComponents.forumOwnedScreen, {}, query),
  forumRecent: (query?: ForumRelationQuery) => screenPath(ForumStackComponents.forumRecentScreen, {}, query),
  forumUnread: (query?: ForumRelationQuery) => screenPath(ForumStackComponents.forumUnreadScreen, {}, query),
  forumPostFavorites: () => fillPath(ForumStackComponents.forumPostFavoriteScreen),
  forumPostSelf: () => fillPath(ForumStackComponents.forumPostSelfScreen),

  // LFG
  /** An LFG list. Without an endpoint it is the default (`all`). */
  lfgList: (endpoint?: LfgListEndpoint, query?: LfgListQuery) =>
    screenPath(LfgStackComponents.lfgListScreen, {endpoint: lfgEndpointSegment(endpoint)}, query),
  lfgCreate: (query?: LfgCreateQuery) => screenPath(LfgStackComponents.lfgCreateScreen, {}, query),
  lfg: (fezID: string) => screenPath(CommonStackComponents.lfgScreen, {fezID}),
  lfgChat: (fezID: string, query?: ChatQuery) => screenPath(CommonStackComponents.lfgChatScreen, {fezID}, query),
  lfgEdit: (fezID: string, query?: ModerateIntentQuery) =>
    screenPath(CommonStackComponents.lfgEditScreen, {fezID}, query),
  lfgParticipation: (fezID: string) => screenPath(CommonStackComponents.lfgParticipationScreen, {fezID}),
  lfgHelp: () => fillPath(CommonStackComponents.lfgHelpScreen),

  // Chats and events that LFG and the forum link to
  privateEventChat: (fezID: string, query?: ChatQuery) =>
    screenPath(CommonStackComponents.privateEventChatScreen, {fezID}, query),
  seamailChat: (fezID: string, query?: SeamailChatQuery) =>
    screenPath(CommonStackComponents.seamailChatScreen, {fezID}, query),
  personalEvent: (eventID: string) => screenPath(CommonStackComponents.personalEventScreen, {eventID}),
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
};
