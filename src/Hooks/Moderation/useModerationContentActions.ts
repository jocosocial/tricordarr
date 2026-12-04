import {type QueryKey, useQueryClient} from '@tanstack/react-query';

import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import type {ContentModerationStatus} from '#src/Enums/ContentModerationStatus';
import {ContentModerationStatusHelpers} from '#src/Helpers/Enums/ContentModerationStatusHelpers';
import {ModeratorActionLogResponseDataHelpers} from '#src/Helpers/Structs/ControllerStructsHelpers';
import {invalidateQueryKeys} from '#src/Libraries/QueryInvalidation';
import {
  type ModerationSetStatePath,
  useCloseReportsMutation,
  useHandleReportsMutation,
  useSetModerationStateMutation,
} from '#src/Queries/Moderation/ModerationMutations';
import type {ReportModerationData} from '#src/Structs/ControllerStructs';

/**
 * Shared set-state / handle-reports / close-reports helpers for per-content moderate screens.
 */
export const useModerationContentActions = (cacheKeys: QueryKey[]) => {
  const queryClient = useQueryClient();
  const {setSnackbarPayload} = useSnackbar();
  const setStateMutation = useSetModerationStateMutation();
  const handleMutation = useHandleReportsMutation();
  const closeMutation = useCloseReportsMutation();
  const keys = cacheKeys.concat(ModeratorActionLogResponseDataHelpers.getCacheKeys());

  const invalidate = async () => {
    await invalidateQueryKeys(queryClient, keys);
  };

  /**
   * Set content moderation status, then optionally run `onSuccess` before
   * invalidating cache keys (so forum list patches apply before refetch).
   */
  const setState = (
    path: ModerationSetStatePath,
    contentID: string,
    state: ContentModerationStatus,
    onSuccess?: () => void,
  ) => {
    setStateMutation.mutate(
      {path, contentID, state},
      {
        onSuccess: async () => {
          onSuccess?.();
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
      {reportID: firstOpen.id},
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
      {reportID: firstOpen.id},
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
