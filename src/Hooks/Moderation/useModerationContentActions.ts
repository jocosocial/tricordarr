import {type QueryKey, useQueryClient} from '@tanstack/react-query';

import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import type {ContentModerationStatus} from '#src/Enums/ContentModerationStatus';
import {ContentModerationStatusHelpers} from '#src/Helpers/Enums/ContentModerationStatusHelpers';
import {countNewReports} from '#src/Libraries/Moderation/ModerationCacheReduction';
import type {ModeratedContentData} from '#src/Libraries/Moderation/ModerationStateContext';
import {invalidateQueryKeys} from '#src/Libraries/QueryInvalidation';
import {getModerationLogCacheKeys} from '#src/Queries/Moderation/ModerationCacheKeys';
import {
  type ModerationSetStatePath,
  useCloseReportsMutation,
  useHandleReportsMutation,
  useSetModerationStateMutation,
} from '#src/Queries/Moderation/ModerationMutations';
import type {ReportModerationData} from '#src/Structs/ControllerStructs';

/**
 * Shared set-state / handle-reports / close-reports helpers for per-content moderate screens.
 *
 * `cacheKeys` must be moderation keys only (`/mod/*`, see `ModerationCacheKeys.ts`). The public caches a
 * set-state touches are patched by `useSetModerationStateMutation`, and the open-report count in the
 * notification data by the handle and close mutations; this hook only refetches the moderation views.
 */
export const useModerationContentActions = (cacheKeys: QueryKey[]) => {
  const queryClient = useQueryClient();
  const {setSnackbarPayload} = useSnackbar();
  const setStateMutation = useSetModerationStateMutation();
  const handleMutation = useHandleReportsMutation();
  const closeMutation = useCloseReportsMutation();
  const keys = cacheKeys.concat(getModerationLogCacheKeys());

  /**
   * Refetch the moderation views of this content, the reports list and the action log. Rule 7.1 of the
   * cache reducer spec: these are server-generated payloads (edit history, reports, log entries) the
   * client cannot construct.
   */
  const invalidate = async () => {
    await invalidateQueryKeys(queryClient, keys);
  };

  /**
   * Set content moderation status. The mutation patches the public caches; on success this refetches the
   * moderation views.
   * @param content The moderation payload of the content, which holds its real fields.
   */
  const setState = (
    path: ModerationSetStatePath,
    contentID: string,
    state: ContentModerationStatus,
    content: ModeratedContentData,
  ) => {
    setStateMutation.mutate(
      {path, contentID, state, content},
      {
        onSuccess: async () => {
          await invalidate();
          setSnackbarPayload({
            message: `State set to ${ContentModerationStatusHelpers.getLabel(state)}.`,
            messageType: 'info',
          });
        },
      },
    );
  };

  const handleAll = (reports: ReportModerationData[]) => {
    const firstOpen = reports.find(report => !report.isClosed);
    if (!firstOpen) {
      return;
    }
    handleMutation.mutate(
      {reportID: firstOpen.id, newReportCount: countNewReports(reports)},
      {
        onSuccess: async () => {
          await invalidate();
          setSnackbarPayload({message: 'Reports marked as being handled.', messageType: 'info'});
        },
      },
    );
  };

  const closeAll = (reports: ReportModerationData[]) => {
    const firstOpen = reports.find(report => !report.isClosed);
    if (!firstOpen) {
      return;
    }
    closeMutation.mutate(
      {reportID: firstOpen.id, newReportCount: countNewReports(reports)},
      {
        onSuccess: async () => {
          await invalidate();
          setSnackbarPayload({message: 'Reports closed.', messageType: 'info'});
        },
      },
    );
  };

  return {
    setState,
    handleAll,
    closeAll,
    invalidate,
    isLoading: setStateMutation.isPending || handleMutation.isPending || closeMutation.isPending,
  };
};
