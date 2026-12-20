import type {QueryKey} from '@tanstack/react-query';

import {UserAccessLevel} from '#src/Enums/UserAccessLevel';
import {getEventCacheKeys} from '#src/Queries/Events/EventCacheKeys';
import {getHuntAdminEndpoint, getHuntEndpoint, HUNT_LIST_ENDPOINT} from '#src/Queries/Hunts/HuntCacheKeys';
import {getLocationCacheKeys} from '#src/Queries/Locations/LocationCacheKeys';
import {getPerformerListCacheKeys, isPerformerDetailEndpoint} from '#src/Queries/Performer/PerformerCacheKeys';

/**
 * Endpoints and key lists for the admin (THO and TwitarrTeam) screens. Admin screens are exempt from the
 * cache reducer pattern (rule 7.1 of the spec): their server-generated payloads (diffs, logs, stats) are
 * refetched by invalidation, so the key lists below carry no reducer. Key lists build on the public
 * domains' builders.
 */

/** Endpoint, and so cache key prefix, of the pending bulk user file verification. */
export const ADMIN_BULK_USER_VERIFY_ENDPOINT = '/admin/bulkuserfile/verify';

/** Endpoint, and so cache key prefix, of the pending bulk performer import diff. */
export const ADMIN_PERFORMER_BULK_VERIFY_ENDPOINT = '/admin/performer/bulk/verify';

/** Endpoint, and so cache key prefix, of the pending performer link spreadsheet verification. */
export const ADMIN_PERFORMER_LINK_VERIFY_ENDPOINT = '/admin/performer/link/verify';

/** Endpoint, and so cache key prefix, of the pending schedule update diff. */
export const ADMIN_SCHEDULE_VERIFY_ENDPOINT = '/admin/schedule/verify';

/** Endpoint, and so cache key prefix, of the list of schedule update logs. */
export const ADMIN_SCHEDULE_LOG_LIST_ENDPOINT = '/admin/schedule/viewlog';

/** Endpoint of one schedule update log. */
export const getAdminScheduleLogEndpoint = (logID: number): string => `${ADMIN_SCHEDULE_LOG_LIST_ENDPOINT}/${logID}`;

/** Endpoint, and so cache key prefix, of the registration code statistics. */
export const ADMIN_REGCODE_STATS_ENDPOINT = '/admin/regcodes/stats';

/** Endpoint of the registration code held by one user. */
export const getAdminRegCodeUserEndpoint = (userID: string): string => `/admin/regcodes/findbyuser/${userID}`;

/** Endpoint of the users holding a registration code. */
export const getAdminRegCodeFindEndpoint = (code: string): string => `/admin/regcodes/find/${encodeURIComponent(code)}`;

/** Endpoint, and so cache key prefix, of the server rollup. */
export const ADMIN_ROLLUP_ENDPOINT = '/admin/rollup';

/** Endpoint, and so cache key prefix, of the server settings. */
export const ADMIN_SERVER_SETTINGS_ENDPOINT = '/admin/serversettings';

/** Endpoint, and so cache key prefix, of the time zone change list. */
export const ADMIN_TIME_ZONE_CHANGES_ENDPOINT = '/admin/timezonechanges';

/** Endpoint, and so cache key prefix, of the list of client apps. */
export const ADMIN_CLIENT_APPS_ENDPOINT = '/admin/clients';

/** Endpoint of one client app. */
export const getAdminClientAppEndpoint = (clientAppID: string): string =>
  `${ADMIN_CLIENT_APPS_ENDPOINT}/${clientAppID}`;

/** Endpoint, and so cache key prefix, of the admin list of locations, hidden ones included. */
export const ADMIN_LOCATIONS_ENDPOINT = '/admin/locations';

/** Endpoint of the diff between the locations and Sched's venue list. */
export const ADMIN_LOCATIONS_SCHED_VERIFY_ENDPOINT = '/admin/locations/sched/verify';

/** Endpoint of the admin sync of locations from Sched. */
export const ADMIN_LOCATIONS_SCHED_APPLY_ENDPOINT = '/admin/locations/sched/apply';

/** Endpoint, and so cache key prefix, of the list of event feedback reports. */
export const ADMIN_FEEDBACK_REPORTS_ENDPOINT = '/admin/feedback/reports';

/** Endpoint of one event feedback report. */
export const getAdminFeedbackReportEndpoint = (feedbackID: string): string => `/admin/feedback/report/${feedbackID}`;

/** Endpoint, and so cache key prefix, of the event feedback statistics. */
export const ADMIN_FEEDBACK_STATS_ENDPOINT = '/admin/feedback/stats';

/** Endpoint of the list of users holding a role, as THO sees it. */
export const getAdminUserRoleEndpoint = (role: string): string => `/admin/userroles/${role}`;

/** Endpoint of the list of users holding a role, as the Shutternaut Manager sees it. */
export const getUserRoleEndpoint = (role: string): string => `/users/userrole/${role}`;

/** The access levels THO manages as lists, each served by its own endpoint. */
export const ADMIN_LISTED_ACCESS_LEVELS = [
  UserAccessLevel.moderator,
  UserAccessLevel.twitarrteam,
  UserAccessLevel.tho,
] as const;

/** Endpoint, and so cache key prefix, of the list of moderators. */
export const ADMIN_MODERATORS_ENDPOINT = '/admin/moderators';

/** Endpoint, and so cache key prefix, of the list of TwitarrTeam members. */
export const ADMIN_TWITARRTEAM_ENDPOINT = '/admin/twitarrteam';

/** Endpoint, and so cache key prefix, of the list of THO members. */
export const ADMIN_THO_ENDPOINT = '/admin/tho';

/** Endpoint of the list holding users at `level`, or undefined for a level that has no list. */
export const getAdminAccessLevelListEndpoint = (level: UserAccessLevel): string | undefined => {
  switch (level) {
    case UserAccessLevel.moderator:
      return ADMIN_MODERATORS_ENDPOINT;
    case UserAccessLevel.twitarrteam:
      return ADMIN_TWITARRTEAM_ENDPOINT;
    case UserAccessLevel.tho:
      return ADMIN_THO_ENDPOINT;
    default:
      return undefined;
  }
};

/** Keys of the pending bulk user file verification. */
export const getBulkUserVerificationCacheKeys = (): QueryKey[] => [[ADMIN_BULK_USER_VERIFY_ENDPOINT]];

/** Keys of the pending bulk performer import diff (both Merge and Overwrite modes). */
export const getPerformerBulkVerifyCacheKeys = (): QueryKey[] => [[ADMIN_PERFORMER_BULK_VERIFY_ENDPOINT]];

/** Keys of the pending performer link spreadsheet verification. */
export const getPerformerLinkVerifyCacheKeys = (): QueryKey[] => [[ADMIN_PERFORMER_LINK_VERIFY_ENDPOINT]];

/**
 * Keys of the public performer and event caches that a bulk import or link apply changes: both performer
 * lists, every performer detail and the event caches (which embed each event's performers).
 */
export const getPerformerImportResultCacheKeys = (): QueryKey[] => [
  ...getPerformerListCacheKeys(),
  ...getEventCacheKeys(),
];

/** Whether a query key is a performer detail query, which an import can change without the ID being known. */
export const isPerformerDetailQueryKey = (queryKey: QueryKey): boolean =>
  typeof queryKey[0] === 'string' && isPerformerDetailEndpoint(queryKey[0]);

/** Keys of the pending schedule update diff. */
export const getScheduleDifferenceCacheKeys = (): QueryKey[] => [[ADMIN_SCHEDULE_VERIFY_ENDPOINT]];

/** Keys of the schedule update logs: the list. */
export const getScheduleLogCacheKeys = (): QueryKey[] => [[ADMIN_SCHEDULE_LOG_LIST_ENDPOINT]];

/** Keys of the registration code statistics. */
export const getRegCodeStatsCacheKeys = (): QueryKey[] => [[ADMIN_REGCODE_STATS_ENDPOINT]];

/** Keys of the registration code held by one user. */
export const getRegCodeUserCacheKeys = (userID: string): QueryKey[] => [[getAdminRegCodeUserEndpoint(userID)]];

/** Keys of the server settings. */
export const getServerSettingsCacheKeys = (): QueryKey[] => [[ADMIN_SERVER_SETTINGS_ENDPOINT]];

/** Keys of the time zone change list. */
export const getTimeZoneChangesCacheKeys = (): QueryKey[] => [[ADMIN_TIME_ZONE_CHANGES_ENDPOINT]];

/**
 * Keys of the event feedback reports list and, when known, one report.
 *
 * @param feedbackID When set, also includes that report's detail query.
 */
export const getFeedbackReportCacheKeys = (feedbackID?: string): QueryKey[] => {
  const keys: QueryKey[] = [[ADMIN_FEEDBACK_REPORTS_ENDPOINT]];
  if (feedbackID) {
    keys.push([getAdminFeedbackReportEndpoint(feedbackID)]);
  }
  return keys;
};

/**
 * Keys of the client app list and, when known, one client app.
 *
 * @param clientAppID When set, also includes that app's detail query.
 */
export const getAdminClientAppCacheKeys = (clientAppID?: string): QueryKey[] => {
  const keys: QueryKey[] = [[ADMIN_CLIENT_APPS_ENDPOINT]];
  if (clientAppID) {
    keys.push([getAdminClientAppEndpoint(clientAppID)]);
  }
  return keys;
};

/**
 * Keys of every cached location list: the admin list (hidden locations included), the Sched diff, and the
 * public list that suggestions and the schedule venue filter read.
 */
export const getAdminLocationCacheKeys = (): QueryKey[] => [
  [ADMIN_LOCATIONS_ENDPOINT],
  [ADMIN_LOCATIONS_SCHED_VERIFY_ENDPOINT],
  ...getLocationCacheKeys(),
];

/** Keys of the event feedback statistics. */
export const getFeedbackStatsCacheKeys = (): QueryKey[] => [[ADMIN_FEEDBACK_STATS_ENDPOINT]];

/**
 * Keys of both users-with-role lists for `role`: THO's and the Shutternaut Manager's. Both are returned so
 * a change made from either screen refreshes the other.
 */
export const getUserRoleListCacheKeys = (role: string): QueryKey[] => [
  [getAdminUserRoleEndpoint(role)],
  [getUserRoleEndpoint(role)],
];

/**
 * Keys of the hunt list and, when known, one hunt with its admin view.
 *
 * @param huntID When set, also includes that hunt and its admin view.
 */
export const getHuntAdminCacheKeys = (huntID?: string): QueryKey[] => {
  const keys: QueryKey[] = [[HUNT_LIST_ENDPOINT]];
  if (huntID) {
    keys.push([getHuntEndpoint(huntID)], [getHuntAdminEndpoint(huntID)]);
  }
  return keys;
};

/** Endpoint, and so cache key prefix, of the list of daily reports. */
export const ADMIN_DAILY_REPORTS_ENDPOINT = '/admin/dailyreport';

/** Endpoint of one daily report. */
export const getAdminDailyReportEndpoint = (reportID: string): string => `${ADMIN_DAILY_REPORTS_ENDPOINT}/${reportID}`;

/** Endpoint of the standalone HTML export of one daily report. */
export const getAdminDailyReportHtmlEndpoint = (reportID: string): string =>
  `${getAdminDailyReportEndpoint(reportID)}/html`;

/**
 * Keys of the daily report list and, when known, one report.
 *
 * @param reportID When set, also includes that report's detail query.
 */
export const getDailyReportCacheKeys = (reportID?: string): QueryKey[] => {
  const keys: QueryKey[] = [[ADMIN_DAILY_REPORTS_ENDPOINT]];
  if (reportID) {
    keys.push([getAdminDailyReportEndpoint(reportID)]);
  }
  return keys;
};

/** Endpoint, and so cache key prefix, of the server audit log. */
export const ADMIN_AUDIT_LOG_ENDPOINT = '/admin/auditlog';

/** Keys of the audit log lists, for every filter. */
export const getAuditLogCacheKeys = (): QueryKey[] => [[ADMIN_AUDIT_LOG_ENDPOINT]];

/** Endpoint, and so cache key prefix, of the daily theme diff against the schedule. */
export const ADMIN_DAILY_THEME_SCHEDULE_VERIFY_ENDPOINT = '/admin/dailytheme/schedule/verify';

/** Keys of the daily theme schedule diff, for every cruise day offset. */
export const getDailyThemeScheduleDifferenceCacheKeys = (): QueryKey[] => [
  [ADMIN_DAILY_THEME_SCHEDULE_VERIFY_ENDPOINT],
];
