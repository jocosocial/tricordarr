import type {CommunitySupportReportStatus} from '#src/Enums/CommunitySupport';
import {useCommunitySupportAccess} from '#src/Hooks/CommunitySupport/useCommunitySupportAccess';
import {
  COMMUNITY_SUPPORT_ACTION_LOG_KEY,
  COMMUNITY_SUPPORT_REPORTS_KEY,
  getCommunitySupportReportEndpoint,
} from '#src/Queries/CommunitySupport/CommunitySupportCacheKeys';
import {useTokenAuthPaginationQuery, useTokenAuthQuery} from '#src/Queries/TokenAuthQuery';
import {
  type CommunitySupportActionListData,
  CommunitySupportActionListDataSchema,
  type CommunitySupportReportData,
  CommunitySupportReportDataSchema,
  type CommunitySupportReportListPageData,
  CommunitySupportReportListPageDataSchema,
} from '#src/Structs/ControllerStructs';
import type {CommunitySupportReportsQuery} from '#src/Structs/QueryStructs';

interface CommunitySupportReportsQueryOptions {
  /** Only reports with one of these statuses. Empty or omitted means every status. */
  statuses?: CommunitySupportReportStatus[];
  enabled?: boolean;
}

/**
 * Paginated Community Support report queue, newest first.
 *
 * Params are only included when set, and statuses are sorted, so that the query key is canonical --
 * the cache reducer judges each cached list on `queryKey[1]`.
 */
export const useCommunitySupportReportsQuery = ({
  statuses,
  enabled = true,
}: CommunitySupportReportsQueryOptions = {}) => {
  const canAccess = useCommunitySupportAccess();
  const queryParams: CommunitySupportReportsQuery = {
    ...(statuses && statuses.length > 0 && {status: [...statuses].sort()}),
  };
  return useTokenAuthPaginationQuery<CommunitySupportReportListPageData>(
    COMMUNITY_SUPPORT_REPORTS_KEY,
    {schema: CommunitySupportReportListPageDataSchema, enabled: enabled && canAccess},
    queryParams,
  );
};

/**
 * A single Community Support report, with its timeline.
 */
export const useCommunitySupportReportQuery = (reportID?: string) => {
  const canAccess = useCommunitySupportAccess();
  return useTokenAuthQuery<CommunitySupportReportData>(getCommunitySupportReportEndpoint(reportID ?? ''), {
    schema: CommunitySupportReportDataSchema,
    enabled: !!reportID && canAccess,
  });
};

/**
 * Paginated team-wide Community Support log, newest first.
 */
export const useCommunitySupportActionLogQuery = () => {
  const canAccess = useCommunitySupportAccess();
  return useTokenAuthPaginationQuery<CommunitySupportActionListData>(COMMUNITY_SUPPORT_ACTION_LOG_KEY, {
    schema: CommunitySupportActionListDataSchema,
    enabled: canAccess,
  });
};
