import {type QueryKey, useQueryClient} from '@tanstack/react-query';
import {useCallback} from 'react';

import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import type {ReportContentType} from '#src/Enums/ReportContentType';
import {applyOpenReportDelta} from '#src/Libraries/Moderation/ModerationCacheReduction';
import type {ReportContent} from '#src/Libraries/Moderation/ReportContent';
import {invalidateQueryKeys} from '#src/Libraries/QueryInvalidation';
import {NOTIFICATION_GLOBAL_ENDPOINT} from '#src/Queries/Alert/NotificationCacheKeys';
import {getModerationLogCacheKeys, getReportPreviewQueryKey} from '#src/Queries/Moderation/ModerationCacheKeys';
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

  /**
   * Refetch the moderation views a moderator action changed, and the action log, which the server writes
   * an entry to for every such action. `keys` must be `/mod/*` keys only (see `ModerationCacheKeys.ts`).
   * Rule 7.1: these are server-generated payloads (edit history, reports, log entries) the client cannot
   * construct. Public caches are patched by the mutation's own reducer action, never invalidated here.
   * Mutations call this from their own `onSuccess`, so it runs even if the screen has gone.
   */
  const invalidateModerationViews = useCallback(
    (keys: QueryKey[]) => invalidateQueryKeys(queryClient, keys.concat(getModerationLogCacheKeys())),
    [queryClient],
  );

  return {adjustOpenReportCount, primeReportPreview, invalidateModerationViews};
};
