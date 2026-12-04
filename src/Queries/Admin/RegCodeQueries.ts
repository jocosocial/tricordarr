import {z} from 'zod';

import {isWellFormed, normalized} from '#src/Libraries/RegistrationCode';
import {useTokenAuthQuery} from '#src/Queries/TokenAuthQuery';
import {
  type RegistrationCodeStatsData,
  RegistrationCodeStatsDataSchema,
  type RegistrationCodeUserData,
  RegistrationCodeUserDataSchema,
} from '#src/Structs/AdminControllerStructs';
import {type UserHeader, UserHeaderSchema} from '#src/Structs/ControllerStructs';

export const useRegCodeForUserQuery = ({userID}: {userID: string}) => {
  return useTokenAuthQuery<RegistrationCodeUserData>(`/admin/regcodes/findbyuser/${userID}`, {
    schema: RegistrationCodeUserDataSchema,
  });
};

export const useRegCodeStatsQuery = (options = {}) => {
  return useTokenAuthQuery<RegistrationCodeStatsData>('/admin/regcodes/stats', {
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
  return useTokenAuthQuery<UserHeader[]>(`/admin/regcodes/find/${encodeURIComponent(code)}`, {
    schema: z.array(UserHeaderSchema),
    ...options,
    enabled: (options?.enabled ?? true) && isWellFormed(regCode),
  });
};
