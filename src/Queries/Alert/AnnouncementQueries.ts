import {z} from 'zod';

import {ANNOUNCEMENTS_ENDPOINT} from '#src/Queries/Alert/NotificationCacheKeys';
import {useTokenAuthQuery} from '#src/Queries/TokenAuthQuery';
import {type AnnouncementData, AnnouncementDataSchema} from '#src/Structs/ControllerStructs';

export const useAnnouncementsQuery = (options = {}, includeInactives = false) => {
  return useTokenAuthQuery<AnnouncementData[]>(
    ANNOUNCEMENTS_ENDPOINT,
    {...options, schema: z.array(AnnouncementDataSchema)},
    includeInactives ? {inactives: 'true'} : undefined,
  );
};
