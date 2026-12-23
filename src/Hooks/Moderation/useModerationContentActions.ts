import type {QueryKey} from '@tanstack/react-query';

import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import type {ContentModerationStatus} from '#src/Enums/ContentModerationStatus';
import {ContentModerationStatusHelpers} from '#src/Helpers/Enums/ContentModerationStatusHelpers';
import {countNewReports} from '#src/Libraries/Moderation/ModerationCacheReduction';
import type {ModeratedContentData} from '#src/Libraries/Moderation/ModerationStateContext';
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
 * notification data by the handle and close mutations, and those mutations refetch the moderation views given
 * as `moderationKeys`, so this hook only passes them along and shows the snackbar. Screens pass `moderationKeys`
 * to their own delete mutations the same way.
 */
export const useModerationContentActions = (cacheKeys: QueryKey[]) => {
  const {setSnackbarPayload} = useSnackbar();
  const setStateMutation = useSetModerationStateMutation();
  const handleMutation = useHandleReportsMutation();
  const closeMutation = useCloseReportsMutation();

  /**
   * Set content moderation status. The mutation patches the public caches and refetches the moderation
   * views.
   * @param content The moderation payload of the content, which holds its real fields.
   */
  const setState = (
    path: ModerationSetStatePath,
    contentID: string,
    state: ContentModerationStatus,
    content: ModeratedContentData,
  ) => {
    setStateMutation.mutate(
      {path, contentID, state, content, moderationKeys: cacheKeys},
      {
        onSuccess: () => {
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
      {reportID: firstOpen.id, newReportCount: countNewReports(reports), moderationKeys: cacheKeys},
      {
        onSuccess: () => {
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
      {reportID: firstOpen.id, newReportCount: countNewReports(reports), moderationKeys: cacheKeys},
      {
        onSuccess: () => {
          setSnackbarPayload({message: 'Reports closed.', messageType: 'info'});
        },
      },
    );
  };

  return {
    setState,
    handleAll,
    closeAll,
    /** Pass as `moderationKeys` to the screen's own moderator mutations, so they refetch these views. */
    moderationKeys: cacheKeys,
    isLoading: setStateMutation.isPending || handleMutation.isPending || closeMutation.isPending,
  };
};
