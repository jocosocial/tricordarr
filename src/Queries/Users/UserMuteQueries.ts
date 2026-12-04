import {z} from 'zod';

import {useTokenAuthQuery} from '#src/Queries/TokenAuthQuery';
import {USER_RELATION_ENDPOINTS} from '#src/Queries/Users/UserRelationConstants';
import {type UserHeader, UserHeaderSchema} from '#src/Structs/ControllerStructs';

export const useUserMutesQuery = (options = {}) => {
  return useTokenAuthQuery<UserHeader[]>(USER_RELATION_ENDPOINTS.mute, {...options, schema: z.array(UserHeaderSchema)});
};
