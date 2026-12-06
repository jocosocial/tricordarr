import {z} from 'zod';

import {UserRoleType} from '#src/Enums/UserRoleType';
import {getAdminUserRoleEndpoint, getUserRoleEndpoint} from '#src/Queries/Admin/AdminCacheKeys';
import {useTokenAuthQuery} from '#src/Queries/TokenAuthQuery';
import {type UserHeader, UserHeaderSchema} from '#src/Structs/ControllerStructs';

export const useUsersWithRoleQuery = ({role}: {role: UserRoleType}, options = {}) => {
  return useTokenAuthQuery<UserHeader[]>(getAdminUserRoleEndpoint(role), {
    ...options,
    schema: z.array(UserHeaderSchema),
  });
};

/**
 * Users holding the Shutternaut role. Swiftarr only serves this to Shutternaut Managers.
 */
export const useShutternautsQuery = (options = {}) => {
  return useTokenAuthQuery<UserHeader[]>(getUserRoleEndpoint(UserRoleType.shutternaut), {
    ...options,
    schema: z.array(UserHeaderSchema),
  });
};
