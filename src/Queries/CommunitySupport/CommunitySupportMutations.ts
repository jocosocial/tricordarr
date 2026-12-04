import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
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
 * Files a Community Support report. Returns the new report.
 * POST /api/v3/communitysupport/report
 */
export const useCommunitySupportReportCreateMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();

  const queryHandler = async ({createData}: {createData: CommunitySupportReportCreateData}) => {
    return await apiPost<CommunitySupportReportData, CommunitySupportReportCreateData>(
      '/communitysupport/report',
      createData,
      {schema: CommunitySupportReportDataSchema},
    );
  };

  return useTokenAuthMutation(queryHandler);
};

/**
 * Changes a report's status, optionally with a note. Returns the updated report.
 * POST /api/v3/communitysupport/report/:report_id/status
 */
export const useCommunitySupportStatusMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();

  const queryHandler = async ({
    reportID,
    statusData,
  }: {
    reportID: string;
    statusData: CommunitySupportStatusChangeData;
  }) => {
    return await apiPost<CommunitySupportReportData, CommunitySupportStatusChangeData>(
      `/communitysupport/report/${reportID}/status`,
      statusData,
      {schema: CommunitySupportReportDataSchema},
    );
  };

  return useTokenAuthMutation(queryHandler);
};

/**
 * Starts the report's discussion thread in the private forum, or returns the existing one.
 * POST /api/v3/communitysupport/report/:report_id/discussion
 */
export const useCommunitySupportDiscussionMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();

  const queryHandler = async ({reportID}: {reportID: string}) => {
    return await apiPost<CommunitySupportDiscussionData>(`/communitysupport/report/${reportID}/discussion`, undefined, {
      schema: CommunitySupportDiscussionDataSchema,
    });
  };

  return useTokenAuthMutation(queryHandler);
};
