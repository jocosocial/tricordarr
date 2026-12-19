import type {QueryKey} from '@tanstack/react-query';

/** Endpoint, and so cache key prefix, of the `UserNotificationData` aggregate (counts, alert words, server state). */
export const NOTIFICATION_GLOBAL_ENDPOINT = '/notification/global';

/**
 * React Query keys to invalidate for the notification aggregate. Only for the cases rule 7.1 of the
 * cache reducer spec allows: an action that changes counts the client cannot compute, or a rollback.
 */
export const getNotificationCacheKeys = (): QueryKey[] => [[NOTIFICATION_GLOBAL_ENDPOINT]];

/** Endpoint, and so cache key prefix, of the announcement list. */
export const ANNOUNCEMENTS_ENDPOINT = '/notification/announcements';

/** Endpoint, and so cache key prefix, of one announcement (Twitarr Team only). */
export const getAnnouncementEndpoint = (announcementID: number): string =>
  `/notification/announcement/${announcementID}`;

/** Endpoint, and so cache key prefix, of the daily theme list. */
export const DAILY_THEMES_ENDPOINT = '/notification/dailythemes';

/**
 * React Query keys of the announcement list, and of one announcement when `announcementID` is given. Only the admin
 * announcement screens invalidate them.
 */
export const getAnnouncementCacheKeys = (announcementID?: number): QueryKey[] => {
  const keys: QueryKey[] = [[ANNOUNCEMENTS_ENDPOINT]];
  if (announcementID !== undefined) {
    keys.push([getAnnouncementEndpoint(announcementID)]);
  }
  return keys;
};

/** React Query keys of the daily theme list. Only the admin daily theme screens invalidate it. */
export const getDailyThemeCacheKeys = (): QueryKey[] => [[DAILY_THEMES_ENDPOINT]];

/** Endpoint, and so cache key prefix, of the server notification log. Read-only: the log has no mutations. */
export const NOTIFICATION_LOG_ENDPOINT = '/notification/log';
