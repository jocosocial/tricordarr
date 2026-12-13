import {z} from 'zod';

import {ANNOUNCEMENTS_ENDPOINT, getAnnouncementEndpoint} from '#src/Queries/Alert/NotificationCacheKeys';
import {useTokenAuthQuery} from '#src/Queries/TokenAuthQuery';
import {type AnnouncementData, AnnouncementDataSchema} from '#src/Structs/ControllerStructs';
import type {AnnouncementsQuery} from '#src/Structs/QueryStructs';

export const useAnnouncementsQuery = (options = {}, includeInactives = false) => {
  return useTokenAuthQuery<AnnouncementData[]>(
    ANNOUNCEMENTS_ENDPOINT,
    {...options, schema: z.array(AnnouncementDataSchema)},
    includeInactives ? ({inactives: true} satisfies AnnouncementsQuery) : undefined,
  );
};

/**
 * Loads one announcement by ID. Twitarr Team only, and includes announcements that are no longer active. The admin
 * announcement list seeds this cache before opening the edit screen.
 */
export const useAnnouncementQuery = (announcementID: number | undefined) => {
  return useTokenAuthQuery<AnnouncementData>(getAnnouncementEndpoint(announcementID ?? 0), {
    enabled: announcementID !== undefined,
    schema: AnnouncementDataSchema,
  });
};
