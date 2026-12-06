import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {useCommunitySupportCacheReducer} from '#src/Hooks/CommunitySupport/useCommunitySupportCacheReducer';
import {useTokenAuthMutation} from '#src/Queries/TokenAuthMutation';
import {
  type CommunitySupportDiscussionData,
  CommunitySupportDiscussionDataSchema,
  type CommunitySupportReportCreateData,
  type CommunitySupportReportData,
  CommunitySupportReportDataSchema,
  type CommunitySupportStatusChangeData,
} from '#src/Structs/ControllerStructs';

/**
 * Files a Community Support report. Returns the new report, which onSuccess adds to the cached lists.
 * POST /api/v3/communitysupport/report
 */
export const useCommunitySupportReportCreateMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const {createReport} = useCommunitySupportCacheReducer();

  const queryHandler = async ({createData}: {createData: CommunitySupportReportCreateData}) => {
    return await apiPost<CommunitySupportReportData, CommunitySupportReportCreateData>(
      '/communitysupport/report',
      createData,
      {schema: CommunitySupportReportDataSchema},
    );
  };

  return useTokenAuthMutation(queryHandler, {
    onSuccess: response => createReport(response.data),
  });
};

/**
 * Changes a report's status, optionally with a note. Returns the updated report, which onSuccess patches
 * into the report caches. `previousReport` is the report as the caller had it cached; the reducer uses it
 * to follow the open report count and to find the new log entries.
 * POST /api/v3/communitysupport/report/:report_id/status
 */
export const useCommunitySupportStatusMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const {updateReport} = useCommunitySupportCacheReducer();

  const queryHandler = async ({
    reportID,
    statusData,
  }: {
    reportID: string;
    statusData: CommunitySupportStatusChangeData;
    previousReport?: CommunitySupportReportData;
  }) => {
    return await apiPost<CommunitySupportReportData, CommunitySupportStatusChangeData>(
      `/communitysupport/report/${reportID}/status`,
      statusData,
      {schema: CommunitySupportReportDataSchema},
    );
  };

  return useTokenAuthMutation(queryHandler, {
    onSuccess: (response, {previousReport}) => updateReport(response.data, previousReport),
  });
};

/**
 * Starts the report's discussion thread in the private forum, or returns the existing one. onSuccess
 * records the thread's ID on the cached report.
 * POST /api/v3/communitysupport/report/:report_id/discussion
 */
export const useCommunitySupportDiscussionMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const {startDiscussion} = useCommunitySupportCacheReducer();

  const queryHandler = async ({reportID}: {reportID: string}) => {
    return await apiPost<CommunitySupportDiscussionData>(`/communitysupport/report/${reportID}/discussion`, undefined, {
      schema: CommunitySupportDiscussionDataSchema,
    });
  };

  return useTokenAuthMutation(queryHandler, {
    onSuccess: (response, {reportID}) => startDiscussion(reportID, response.data.forumID),
  });
};
