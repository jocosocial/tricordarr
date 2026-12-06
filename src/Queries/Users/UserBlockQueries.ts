import {z} from 'zod';

import {useTokenAuthQuery} from '#src/Queries/TokenAuthQuery';
import {USER_RELATION_ENDPOINTS} from '#src/Queries/User/UserCacheKeys';
import {type UserHeader, UserHeaderSchema} from '#src/Structs/ControllerStructs';

export const useUserBlocksQuery = (options = {}) => {
  return useTokenAuthQuery<UserHeader[]>(USER_RELATION_ENDPOINTS.block, {
    ...options,
    schema: z.array(UserHeaderSchema),
  });
};
