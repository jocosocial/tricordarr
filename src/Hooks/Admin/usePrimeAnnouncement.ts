import {useQueryClient} from '@tanstack/react-query';
import {useCallback} from 'react';

import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {getAnnouncementEndpoint} from '#src/Queries/Alert/NotificationCacheKeys';
import type {AnnouncementData} from '#src/Structs/ControllerStructs';

/**
 * Returns a function that seeds the single-announcement cache from a list entry the caller holds, so the edit
 * screen, which takes only an `announcementID` route param, renders at once. Marked stale, so the screen still
 * refetches normally.
 */
export const usePrimeAnnouncement = () => {
  const queryClient = useQueryClient();
  const {queryKeyExtraData} = useSwiftarrQueryClient();
  return useCallback(
    (announcement: AnnouncementData) => {
      queryClient.setQueryData<AnnouncementData>(
        [getAnnouncementEndpoint(announcement.id), undefined, ...queryKeyExtraData],
        announcement,
        {updatedAt: 0},
      );
    },
    [queryClient, queryKeyExtraData],
  );
};
