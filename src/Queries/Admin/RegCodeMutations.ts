import {useQueryClient} from '@tanstack/react-query';

import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {RegistrationCodeUserDataHelpers} from '#src/Helpers/Structs/AdminControllerStructsHelpers';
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
    onSuccess: (_data, variables) => {
      const keys = RegistrationCodeUserDataHelpers.getCacheKeys(variables.userID);
      keys.forEach(key => queryClient.invalidateQueries({queryKey: key}));
    },
  });
};
