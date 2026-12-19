import {z} from 'zod';

import {isWellFormed, normalized} from '#src/Libraries/RegistrationCode';
import {
  ADMIN_REGCODE_STATS_ENDPOINT,
  getAdminRegCodeFindEndpoint,
  getAdminRegCodeUserEndpoint,
} from '#src/Queries/Admin/AdminCacheKeys';
import {useTokenAuthQuery} from '#src/Queries/TokenAuthQuery';
import {
  type RegistrationCodeStatsData,
  RegistrationCodeStatsDataSchema,
  type RegistrationCodeUserData,
  RegistrationCodeUserDataSchema,
} from '#src/Structs/AdminControllerStructs';
import {type UserHeader, UserHeaderSchema} from '#src/Structs/ControllerStructs';

export const useRegCodeForUserQuery = ({userID}: {userID: string}) => {
  return useTokenAuthQuery<RegistrationCodeUserData>(getAdminRegCodeUserEndpoint(userID), {
    schema: RegistrationCodeUserDataSchema,
  });
};

export const useRegCodeStatsQuery = (options = {}) => {
  return useTokenAuthQuery<RegistrationCodeStatsData>(ADMIN_REGCODE_STATS_ENDPOINT, {
    ...options,
    schema: RegistrationCodeStatsDataSchema,
  });
};

/**
 * Looks up accounts associated with a registration code.
 * Disabled until `regCode` is well-formed (6 alphanumeric characters, optional spaces).
 */
export const useUserForRegCodeQuery = ({regCode}: {regCode: string}, options?: {enabled?: boolean}) => {
  const code = normalized(regCode);
  return useTokenAuthQuery<UserHeader[]>(getAdminRegCodeFindEndpoint(code), {
    schema: z.array(UserHeaderSchema),
    ...options,
    enabled: (options?.enabled ?? true) && isWellFormed(regCode),
  });
};
