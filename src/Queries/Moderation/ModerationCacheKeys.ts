import type {QueryKey} from '@tanstack/react-query';

import {getQuartermasterModerationEndpoint} from '#src/Queries/Quartermaster/QuartermasterCacheKeys';

/**
 * Query keys for the moderator views (`/mod/*`). Every one of these is a server-generated payload
 * (reports, edit logs, action logs) the client cannot construct, so rule 7.1 of the cache reducer spec
 * allows invalidating them on a success path. Public caches are never listed here: a moderator action
 * reaches them through the reducers (`useForumCacheReducer`, `useFezCacheReducer`, and so on).
 */

/**
 * Cache key prefix of the client-only preview of the content being reported. Not an endpoint: the report screen's
 * caller seeds it, because there is no reporter-visible fetch-by-ID for every kind of content (a fez post, a
 * photostream image). It is never dehydrated, so it does not outlive the app session.
 */
export const REPORT_PREVIEW_ENDPOINT = 'client:report-preview';

/**
 * Full query key of the report preview for one piece of content. Shaped like a `useTokenAuthQuery` key,
 * `[endpoint, params, ...queryKeyExtraData]`, so the session check when persisting applies to it.
 */
export const getReportPreviewQueryKey = (
  contentType: string,
  contentID: string | number,
  queryKeyExtraData: readonly unknown[],
): QueryKey => [REPORT_PREVIEW_ENDPOINT, {contentType, contentID: String(contentID)}, ...queryKeyExtraData];

/** Endpoint, and so cache key prefix, of the list of all user reports. */
export const MODERATION_REPORTS_ENDPOINT = '/mod/reports';

/** Endpoint, and so cache key prefix, of the paginated moderator action log. */
export const MODERATION_LOG_ENDPOINT = '/mod/moderationlog';

/** Endpoint of the moderation view of one forum post. */
export const getForumPostModerationEndpoint = (postID: string | number): string => `/mod/forumpost/${postID}`;

/** Endpoint of the moderation view of one forum thread. */
export const getForumModerationEndpoint = (forumID: string): string => `/mod/forum/${forumID}`;

/** Endpoint of the moderation view of one fez (LFG, seamail or private event). */
export const getFezModerationEndpoint = (fezID: string): string => `/mod/fez/${fezID}`;

/** Endpoint of the moderation view of one fez post. */
export const getFezPostModerationEndpoint = (postID: string | number): string => `/mod/fezpost/${postID}`;

/** Endpoint of the moderation view of one user's profile. */
export const getUserProfileModerationEndpoint = (userID: string): string => `/mod/profile/${userID}`;

/** Endpoint of the moderation view of one user account. */
export const getUserModerationEndpoint = (userID: string): string => `/mod/user/${userID}`;

/** Endpoint of the moderation view of one photostream photo. */
export const getPhotostreamModerationEndpoint = (photoID: string): string => `/mod/photostream/${photoID}`;

/** Endpoint of the moderation view of one private event. */
export const getPrivateEventModerationEndpoint = (eventID: string): string => `/mod/privateevent/${eventID}`;

/** Endpoint of the moderator list of Micro Karaoke songs. */
export const MODERATION_MICRO_KARAOKE_SONG_LIST_ENDPOINT = '/mod/microkaraoke/songlist';

/** Endpoint of the moderator view of one Micro Karaoke song. */
export const getMicroKaraokeSongModerationEndpoint = (songID: number): string => `/mod/microkaraoke/song/${songID}`;

/** Endpoint of the moderator view of one Micro Karaoke song's snippets. */
export const getMicroKaraokeSnippetsModerationEndpoint = (songID: number): string =>
  `/mod/microkaraoke/snippets/${songID}`;

/** Keys of the moderator action log, whose new entries the server writes. */
export const getModerationLogCacheKeys = (): QueryKey[] => [[MODERATION_LOG_ENDPOINT]];

/** Keys of the reports list, shared by every per-content moderation key list below. */
export const getReportModerationCacheKeys = (): QueryKey[] => [[MODERATION_REPORTS_ENDPOINT]];

/** Moderation keys for a forum post: the reports plus, when known, that post's moderation view. */
export const getForumPostModerationCacheKeys = (postID?: string): QueryKey[] =>
  getReportModerationCacheKeys().concat(postID ? [[getForumPostModerationEndpoint(postID)]] : []);

/** Moderation keys for a forum thread: the reports plus, when known, that thread's moderation view. */
export const getForumModerationCacheKeys = (forumID?: string): QueryKey[] =>
  getReportModerationCacheKeys().concat(forumID ? [[getForumModerationEndpoint(forumID)]] : []);

/** Moderation keys for a fez: the reports plus, when known, that fez's moderation view. */
export const getFezModerationCacheKeys = (fezID?: string): QueryKey[] =>
  getReportModerationCacheKeys().concat(fezID ? [[getFezModerationEndpoint(fezID)]] : []);

/** Moderation keys for a fez post: the reports plus, when known, that post's moderation view. */
export const getFezPostModerationCacheKeys = (postID?: string): QueryKey[] =>
  getReportModerationCacheKeys().concat(postID ? [[getFezPostModerationEndpoint(postID)]] : []);

/** Moderation keys for a user's profile: the reports plus, when known, that profile's moderation view. */
export const getProfileModerationCacheKeys = (userID?: string): QueryKey[] =>
  getReportModerationCacheKeys().concat(userID ? [[getUserProfileModerationEndpoint(userID)]] : []);

/** Moderation keys for a user account: the reports plus, when known, that user's moderation view. */
export const getUserModerationCacheKeys = (userID?: string): QueryKey[] =>
  getReportModerationCacheKeys().concat(userID ? [[getUserModerationEndpoint(userID)]] : []);

/** Moderation keys for a photostream photo: the reports plus, when known, that photo's moderation view. */
export const getPhotostreamModerationCacheKeys = (photoID?: string): QueryKey[] =>
  getReportModerationCacheKeys().concat(photoID ? [[getPhotostreamModerationEndpoint(photoID)]] : []);

/** Moderation keys for a private event: the reports plus, when known, that event's moderation view. */
export const getPrivateEventModerationCacheKeys = (eventID?: string): QueryKey[] =>
  getReportModerationCacheKeys().concat(eventID ? [[getPrivateEventModerationEndpoint(eventID)]] : []);

/** Moderation keys for a Quartermastarr item: the reports plus that item's moderation view. */
export const getQuartermasterModerationCacheKeys = (itemID: string): QueryKey[] =>
  getReportModerationCacheKeys().concat([[getQuartermasterModerationEndpoint(itemID)]]);

/**
 * Moderation keys for Micro Karaoke: the song list and reports plus, when known, that song's moderation
 * view and snippets.
 */
export const getMicroKaraokeModerationCacheKeys = (songID?: number): QueryKey[] => {
  const keys: QueryKey[] = [[MODERATION_MICRO_KARAOKE_SONG_LIST_ENDPOINT]];
  if (songID !== undefined) {
    keys.push([getMicroKaraokeSongModerationEndpoint(songID)]);
    keys.push([getMicroKaraokeSnippetsModerationEndpoint(songID)]);
  }
  return keys.concat(getReportModerationCacheKeys());
};
