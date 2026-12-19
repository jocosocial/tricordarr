import {z} from 'zod';

import {
  ADMIN_MODERATORS_ENDPOINT,
  ADMIN_THO_ENDPOINT,
  ADMIN_TWITARRTEAM_ENDPOINT,
} from '#src/Queries/Admin/AdminCacheKeys';
import {useTokenAuthQuery} from '#src/Queries/TokenAuthQuery';
import {type UserHeader, UserHeaderSchema} from '#src/Structs/ControllerStructs';

export const useModeratorsQuery = (options = {}) => {
  return useTokenAuthQuery<UserHeader[]>(ADMIN_MODERATORS_ENDPOINT, {...options, schema: z.array(UserHeaderSchema)});
};

export const useTwitarrTeamQuery = (options = {}) => {
  return useTokenAuthQuery<UserHeader[]>(ADMIN_TWITARRTEAM_ENDPOINT, {...options, schema: z.array(UserHeaderSchema)});
};

export const useTHOQuery = (options = {}) => {
  return useTokenAuthQuery<UserHeader[]>(ADMIN_THO_ENDPOINT, {...options, schema: z.array(UserHeaderSchema)});
};
