import type {QueryKey} from '@tanstack/react-query';

/**
 * Key prefix shared by every Community Support report list query, whatever its status filter.
 * Prefix-matching is per array element, so this does not match `/communitysupport/report/:id`.
 */
export const COMMUNITY_SUPPORT_REPORTS_KEY = '/communitysupport/reports';

/**
 * Key of the team-wide action log query.
 */
export const COMMUNITY_SUPPORT_ACTION_LOG_KEY = '/communitysupport/actionlog';

/**
 * Endpoint (and so the first query-key element) of a single report's detail query.
 */
export const getCommunitySupportReportEndpoint = (reportID: string): string => `/communitysupport/report/${reportID}`;

/**
 * React Query keys to invalidate for Community Support data. Invalidation is an escape
 * hatch for rollback and desync only -- successful mutations go through
 * `useCommunitySupportCacheReducer`.
 *
 * @param reportID When set, also includes that report's detail query.
 */
export const getCommunitySupportCacheKeys = ({reportID}: {reportID?: string} = {}): QueryKey[] => {
  const keys: QueryKey[] = [[COMMUNITY_SUPPORT_REPORTS_KEY], [COMMUNITY_SUPPORT_ACTION_LOG_KEY]];
  if (reportID) {
    keys.push([getCommunitySupportReportEndpoint(reportID)]);
  }
  return keys;
};
