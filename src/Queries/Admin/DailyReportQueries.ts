import {useAdminAccess} from '#src/Hooks/Admin/useAdminAccess';
import {ADMIN_DAILY_REPORTS_ENDPOINT, getAdminDailyReportEndpoint} from '#src/Queries/Admin/AdminCacheKeys';
import {useTokenAuthPaginationQuery, useTokenAuthQuery} from '#src/Queries/TokenAuthQuery';
import {type Paginated, PaginatedSchema} from '#src/Structs/ControllerStructs';
import {
  type DailyReportData,
  DailyReportDataSchema,
  type DailyReportListData,
  DailyReportListDataSchema,
} from '#src/Structs/DailyReportStructs';

/**
 * Paginated list of daily reports, newest reporting period first.
 */
export const useDailyReportsQuery = () => {
  const {canManageDailyReports} = useAdminAccess();
  return useTokenAuthPaginationQuery<Paginated<DailyReportListData>>(ADMIN_DAILY_REPORTS_ENDPOINT, {
    schema: PaginatedSchema(DailyReportListDataSchema),
    enabled: canManageDailyReports,
  });
};

/**
 * One full daily report: its text sections and the stats they were drafted from.
 */
export const useDailyReportQuery = (reportID?: string) => {
  const {canManageDailyReports} = useAdminAccess();
  return useTokenAuthQuery<DailyReportData>(getAdminDailyReportEndpoint(reportID ?? ''), {
    schema: DailyReportDataSchema,
    enabled: !!reportID && canManageDailyReports,
  });
};
