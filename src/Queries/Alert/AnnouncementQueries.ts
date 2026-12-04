import {z} from 'zod';

import {useTokenAuthQuery} from '#src/Queries/TokenAuthQuery';
import {type AnnouncementData, AnnouncementDataSchema} from '#src/Structs/ControllerStructs';

export const useAnnouncementsQuery = (options = {}, includeInactives = false) => {
  return useTokenAuthQuery<AnnouncementData[]>(
    '/notification/announcements',
    {...options, schema: z.array(AnnouncementDataSchema)},
    includeInactives ? {inactives: 'true'} : undefined,
  );
};
