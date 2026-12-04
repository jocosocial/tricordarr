import {type InfiniteData, useQueryClient} from '@tanstack/react-query';
import {useCallback} from 'react';

import {CommunitySupportReportStatusHelpers} from '#src/Helpers/Enums/CommunitySupportHelpers';
import {UserNotificationDataHelpers} from '#src/Helpers/Structs/ControllerStructsHelpers';
import {
  applyCreatedActions,
  applyCreatedReport,
  applyDiscussionStarted,
  applyUpdatedReport,
  type CommunitySupportReportListParams,
} from '#src/Libraries/CommunitySupport/CommunitySupportCacheReduction';
import {
  COMMUNITY_SUPPORT_ACTION_LOG_KEY,
  COMMUNITY_SUPPORT_REPORTS_KEY,
  getCommunitySupportReportEndpoint,
} from '#src/Queries/CommunitySupport/CommunitySupportCacheKeys';
import type {
  CommunitySupportActionListData,
  CommunitySupportReportData,
  CommunitySupportReportListPageData,
  UserNotificationData,
} from '#src/Structs/ControllerStructs';

/**
 * Hook that exposes discrete actions for updating React Query caches after Community Support
 * mutations. No local state -- just named functions that transform the cache.
 *
 * Each cached `/communitysupport/reports` list is judged on its own `queryKey[1]` params (the status
 * filter); see `CommunitySupportCacheReduction` for the per-list rules. The report detail cache is
 * written from the mutation response, and the open report count in the notification data follows the
 * report's open/closed transition.
 */
export const useCommunitySupportCacheReducer = () => {
  const queryClient = useQueryClient();

  /**
   * Add `delta` to the open report count in the cached notification data.
   */
  const adjustOpenReportCount = useCallback(
    (delta: number) => {
      if (delta === 0) {
        return;
      }
      queryClient.setQueriesData<UserNotificationData>(
        {queryKey: UserNotificationDataHelpers.getCacheKeys()[0]},
        oldData =>
          oldData?.communitySupportData
            ? {
                ...oldData,
                communitySupportData: {
                  ...oldData.communitySupportData,
                  openReportCount: Math.max(0, oldData.communitySupportData.openReportCount + delta),
                },
              }
            : oldData,
      );
    },
    [queryClient],
  );

  /**
   * Add the action log entries a mutation created to the cached log.
   */
  const addActionsToLog = useCallback(
    (report: CommunitySupportReportData, actionIDs: Set<string>) => {
      const created = report.actions.filter(action => actionIDs.has(action.id));
      if (created.length === 0) {
        return;
      }
      queryClient.setQueriesData<InfiniteData<CommunitySupportActionListData>>(
        {queryKey: [COMMUNITY_SUPPORT_ACTION_LOG_KEY]},
        oldData => (oldData ? applyCreatedActions(oldData, created) : oldData),
      );
    },
    [queryClient],
  );

  /**
   * Prepend a newly filed report to every list cache it belongs in, seed its detail cache, and
   * record the new log entry.
   * @param report The report returned by the create endpoint.
   */
  const createReport = useCallback(
    (report: CommunitySupportReportData) => {
      void queryClient.cancelQueries({queryKey: [COMMUNITY_SUPPORT_REPORTS_KEY]});
      for (const query of queryClient.getQueryCache().findAll({queryKey: [COMMUNITY_SUPPORT_REPORTS_KEY]})) {
        const params = query.queryKey[1] as CommunitySupportReportListParams | undefined;
        queryClient.setQueryData<InfiniteData<CommunitySupportReportListPageData>>(query.queryKey, oldData =>
          oldData ? applyCreatedReport(oldData, params, report) : oldData,
        );
      }
      queryClient.setQueriesData<CommunitySupportReportData>(
        {queryKey: [getCommunitySupportReportEndpoint(report.id)]},
        () => report,
      );
      addActionsToLog(report, new Set(report.actions.map(action => action.id)));
      adjustOpenReportCount(CommunitySupportReportStatusHelpers.isOpen(report.status) ? 1 : 0);
    },
    [queryClient, addActionsToLog, adjustOpenReportCount],
  );

  /**
   * Apply an updated report (a status change, or a started discussion) to the detail cache and every
   * list cache, and record any new log entries.
   * @param report The report returned by the status endpoint, or the cached report patched with a forum ID.
   * @param previous The report as it was cached before this update, if known. Used to follow the open
   * report count and to find the log entries that are new.
   */
  const updateReport = useCallback(
    (report: CommunitySupportReportData, previous?: CommunitySupportReportData) => {
      void queryClient.cancelQueries({queryKey: [COMMUNITY_SUPPORT_REPORTS_KEY]});
      queryClient.setQueriesData<CommunitySupportReportData>(
        {queryKey: [getCommunitySupportReportEndpoint(report.id)]},
        () => report,
      );
      for (const query of queryClient.getQueryCache().findAll({queryKey: [COMMUNITY_SUPPORT_REPORTS_KEY]})) {
        const params = query.queryKey[1] as CommunitySupportReportListParams | undefined;
        queryClient.setQueryData<InfiniteData<CommunitySupportReportListPageData>>(query.queryKey, oldData =>
          oldData ? applyUpdatedReport(oldData, params, report) : oldData,
        );
      }
      if (previous) {
        const knownActionIDs = new Set(previous.actions.map(action => action.id));
        addActionsToLog(report, new Set(report.actions.filter(a => !knownActionIDs.has(a.id)).map(a => a.id)));
        const wasOpen = CommunitySupportReportStatusHelpers.isOpen(previous.status);
        const isOpen = CommunitySupportReportStatusHelpers.isOpen(report.status);
        adjustOpenReportCount(wasOpen === isOpen ? 0 : isOpen ? 1 : -1);
      }
    },
    [queryClient, addActionsToLog, adjustOpenReportCount],
  );

  /**
   * Record that a report now has a discussion thread, in the detail cache and every list cache.
   * The discussion endpoint returns only the thread's ID, so the cached report is patched; the
   * timeline's new "Discussion started" entry isn't known until the report is next fetched.
   * @param reportID The report the thread belongs to.
   * @param forumID The thread's ID.
   */
  const startDiscussion = useCallback(
    (reportID: string, forumID: string) => {
      void queryClient.cancelQueries({queryKey: [COMMUNITY_SUPPORT_REPORTS_KEY]});
      queryClient.setQueriesData<CommunitySupportReportData>(
        {queryKey: [getCommunitySupportReportEndpoint(reportID)]},
        oldData => (oldData ? {...oldData, forumID} : oldData),
      );
      for (const query of queryClient.getQueryCache().findAll({queryKey: [COMMUNITY_SUPPORT_REPORTS_KEY]})) {
        queryClient.setQueryData<InfiniteData<CommunitySupportReportListPageData>>(query.queryKey, oldData =>
          oldData ? applyDiscussionStarted(oldData, reportID) : oldData,
        );
      }
    },
    [queryClient],
  );

  return {createReport, updateReport, startDiscussion};
};
