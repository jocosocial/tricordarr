import {useQueryClient} from '@tanstack/react-query';
import {useCallback} from 'react';

import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {getAnnouncementEndpoint} from '#src/Queries/Alert/NotificationCacheKeys';
import type {AnnouncementData} from '#src/Structs/ControllerStructs';

/**
 * Hook that exposes discrete actions for the announcement caches.
 */
export const useAnnouncementCacheReducer = () => {
  const queryClient = useQueryClient();
  const {queryKeyExtraData} = useSwiftarrQueryClient();

  /**
   * Store an announcement from the admin list in the single-announcement cache, so the edit screen, which takes
   * only an `announcementID` route param, renders at once. Marked stale, so the screen still refetches.
   */
  const primeAnnouncement = useCallback(
    (announcement: AnnouncementData) => {
      queryClient.setQueryData<AnnouncementData>(
        [getAnnouncementEndpoint(announcement.id), undefined, ...queryKeyExtraData],
        announcement,
        {updatedAt: 0},
      );
    },
    [queryClient, queryKeyExtraData],
  );

  return {primeAnnouncement};
};
