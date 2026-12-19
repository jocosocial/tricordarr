import {useQueryClient} from '@tanstack/react-query';
import {useCallback} from 'react';

import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import type {ReportContentType} from '#src/Enums/ReportContentType';
import {applyOpenReportDelta} from '#src/Libraries/Moderation/ModerationCacheReduction';
import type {ReportContent} from '#src/Libraries/Moderation/ReportContent';
import {NOTIFICATION_GLOBAL_ENDPOINT} from '#src/Queries/Alert/NotificationCacheKeys';
import {getReportPreviewQueryKey} from '#src/Queries/Moderation/ModerationCacheKeys';
import type {UserNotificationData} from '#src/Structs/ControllerStructs';

/**
 * Hook that exposes the cache actions the moderator-only mutations share. No local state -- just named
 * functions that transform the cache. The `/mod/*` views are server-generated and are invalidated by
 * their mutations (rule 7.1); this reducer writes the public aggregate a moderator action determines, and the
 * client-side preview of content being reported.
 */
export const useModerationCacheReducer = () => {
  const queryClient = useQueryClient();
  const {queryKeyExtraData} = useSwiftarrQueryClient();

  /**
   * Add `delta` to the moderator open-report count in the cached notification data, which Handle All and
   * Close All lower by the number of new reports they take.
   */
  const adjustOpenReportCount = useCallback(
    (delta: number) => {
      queryClient.setQueriesData<UserNotificationData>({queryKey: [NOTIFICATION_GLOBAL_ENDPOINT]}, oldData =>
        oldData ? applyOpenReportDelta(oldData, delta) : oldData,
      );
    },
    [queryClient],
  );

  /**
   * Store the content about to be reported so the report screen, which takes only a content type and ID as route
   * params, can preview it. The data has no endpoint: it is the reporter's own view of the content. Read back with
   * `useReportPreview`. Never persisted.
   */
  const primeReportPreview = useCallback(
    (contentType: ReportContentType, contentID: string | number, content: ReportContent) => {
      queryClient.setQueryData<ReportContent>(
        getReportPreviewQueryKey(contentType, contentID, queryKeyExtraData),
        content,
      );
    },
    [queryClient, queryKeyExtraData],
  );

  return {adjustOpenReportCount, primeReportPreview};
};
