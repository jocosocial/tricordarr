import {z} from 'zod';

import {UserRoleType} from '#src/Enums/UserRoleType';
import {useTokenAuthQuery} from '#src/Queries/TokenAuthQuery';
import {type UserHeader, UserHeaderSchema} from '#src/Structs/ControllerStructs';

export const useUsersWithRoleQuery = ({role}: {role: UserRoleType}, options = {}) => {
  return useTokenAuthQuery<UserHeader[]>(`/admin/userroles/${role}`, {...options, schema: z.array(UserHeaderSchema)});
};

/**
 * Users holding the Shutternaut role. Swiftarr only serves this to Shutternaut Managers.
 */
export const useShutternautsQuery = (options = {}) => {
  return useTokenAuthQuery<UserHeader[]>(`/users/userrole/${UserRoleType.shutternaut}`, {
    ...options,
    schema: z.array(UserHeaderSchema),
  });
};
