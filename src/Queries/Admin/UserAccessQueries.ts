import {z} from 'zod';

import {useTokenAuthQuery} from '#src/Queries/TokenAuthQuery';
import {type UserHeader, UserHeaderSchema} from '#src/Structs/ControllerStructs';

export const useModeratorsQuery = (options = {}) => {
  return useTokenAuthQuery<UserHeader[]>('/admin/moderators', {...options, schema: z.array(UserHeaderSchema)});
};

export const useTwitarrTeamQuery = (options = {}) => {
  return useTokenAuthQuery<UserHeader[]>('/admin/twitarrteam', {...options, schema: z.array(UserHeaderSchema)});
};

export const useTHOQuery = (options = {}) => {
  return useTokenAuthQuery<UserHeader[]>('/admin/tho', {...options, schema: z.array(UserHeaderSchema)});
};
