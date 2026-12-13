import {useQueryClient} from '@tanstack/react-query';

import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {
  ADMIN_DAILY_REPORTS_ENDPOINT,
  getAdminDailyReportEndpoint,
  getAdminDailyReportHtmlEndpoint,
  getDailyReportCacheKeys,
} from '#src/Queries/Admin/AdminCacheKeys';
import {useTokenAuthMutation} from '#src/Queries/TokenAuthMutation';
import {
  type DailyReportCreateData,
  type DailyReportData,
  DailyReportDataSchema,
  type DailyReportUpdateData,
} from '#src/Structs/DailyReportStructs';

/**
 * Drafts a new daily report from the server's data. An empty body takes the default reporting period.
 */
export const useDailyReportCreateMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const queryClient = useQueryClient();

  const mutationFn = async (data: DailyReportCreateData) => {
    return await apiPost<DailyReportData, DailyReportCreateData>(`${ADMIN_DAILY_REPORTS_ENDPOINT}/create`, data, {
      schema: DailyReportDataSchema,
    });
  };

  return useTokenAuthMutation(mutationFn, {
    // Admin screens: exempt from the reducer pattern (rule 7.1), so success invalidates.
    onSuccess: () => {
      getDailyReportCacheKeys().forEach(key => queryClient.invalidateQueries({queryKey: key}));
    },
  });
};

interface DailyReportUpdateProps {
  reportID: string;
  data: DailyReportUpdateData;
}

/**
 * Changes the fields present in `data`. Also finalizes or reopens a report, via `data.status`.
 */
export const useDailyReportUpdateMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const queryClient = useQueryClient();

  const mutationFn = async ({reportID, data}: DailyReportUpdateProps) => {
    return await apiPost<DailyReportData, DailyReportUpdateData>(
      `${getAdminDailyReportEndpoint(reportID)}/update`,
      data,
      {schema: DailyReportDataSchema},
    );
  };

  return useTokenAuthMutation(mutationFn, {
    // Admin screens: exempt from the reducer pattern (rule 7.1), so success invalidates.
    onSuccess: (_response, {reportID}) => {
      getDailyReportCacheKeys(reportID).forEach(key => queryClient.invalidateQueries({queryKey: key}));
    },
  });
};

/**
 * Re-measures the report's period and redrafts the server-written sections, overwriting any edits to them.
 */
export const useDailyReportRegenerateMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const queryClient = useQueryClient();

  const mutationFn = async (reportID: string) => {
    return await apiPost<DailyReportData>(`${getAdminDailyReportEndpoint(reportID)}/regenerate`, undefined, {
      schema: DailyReportDataSchema,
    });
  };

  return useTokenAuthMutation(mutationFn, {
    // Admin screens: exempt from the reducer pattern (rule 7.1), so success invalidates.
    onSuccess: (_response, reportID) => {
      getDailyReportCacheKeys(reportID).forEach(key => queryClient.invalidateQueries({queryKey: key}));
    },
  });
};

/**
 * Deletes a report. The server soft-deletes it, so it only leaves the list.
 */
export const useDailyReportDeleteMutation = () => {
  const {apiDelete} = useSwiftarrQueryClient();
  const queryClient = useQueryClient();

  const mutationFn = async (reportID: string) => {
    return await apiDelete(getAdminDailyReportEndpoint(reportID));
  };

  return useTokenAuthMutation(mutationFn, {
    // Admin screens: exempt from the reducer pattern (rule 7.1), so success invalidates.
    onSuccess: () => {
      getDailyReportCacheKeys().forEach(key => queryClient.invalidateQueries({queryKey: key}));
    },
  });
};

/**
 * Fetches the report's standalone HTML export from `GET /api/v3/admin/dailyreport/:id/html`. Needs the auth
 * token, so it goes through ServerQueryClient rather than a plain link. Not validated: it's a file, not a struct.
 */
export const useDailyReportHtmlMutation = () => {
  const {ServerQueryClient} = useSwiftarrQueryClient();

  const mutationFn = async (reportID: string) => {
    const response = await ServerQueryClient.get<string>(getAdminDailyReportHtmlEndpoint(reportID), {
      responseType: 'text',
      headers: {Accept: 'text/html'},
    });
    return response.data;
  };

  return useTokenAuthMutation(mutationFn);
};
