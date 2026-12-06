import {useQueryClient} from '@tanstack/react-query';
import {useCallback} from 'react';

import {applyOpenReportDelta} from '#src/Libraries/Moderation/ModerationCacheReduction';
import {NOTIFICATION_GLOBAL_ENDPOINT} from '#src/Queries/Alert/NotificationCacheKeys';
import type {UserNotificationData} from '#src/Structs/ControllerStructs';

/**
 * Hook that exposes the cache actions the moderator-only mutations share. No local state -- just named
 * functions that transform the cache. The `/mod/*` views are server-generated and are invalidated by
 * their mutations (rule 7.1); this reducer only writes the public aggregate a moderator action determines.
 */
export const useModerationCacheReducer = () => {
  const queryClient = useQueryClient();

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

  return {adjustOpenReportCount};
};
