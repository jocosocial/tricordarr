import {useQueryClient} from '@tanstack/react-query';

import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {getRegCodeUserCacheKeys} from '#src/Queries/Admin/AdminCacheKeys';
import {useTokenAuthMutation} from '#src/Queries/TokenAuthMutation';
import {type RegistrationCodeUserData, RegistrationCodeUserDataSchema} from '#src/Structs/AdminControllerStructs';

interface UnlockRegCodeMutationProps {
  userID: string;
}

export const useUnlockRegCodeMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const queryClient = useQueryClient();

  const mutationFn = async ({userID}: UnlockRegCodeMutationProps) => {
    return await apiPost<RegistrationCodeUserData>(`/admin/regcodes/unlock/${userID}`, undefined, {
      schema: RegistrationCodeUserDataSchema,
    });
  };

  return useTokenAuthMutation(mutationFn, {
    // Admin screens: exempt from the reducer pattern (rule 7.1), so success invalidates.
    onSuccess: (_data, variables) => {
      const keys = getRegCodeUserCacheKeys(variables.userID);
      keys.forEach(key => queryClient.invalidateQueries({queryKey: key}));
    },
  });
};
