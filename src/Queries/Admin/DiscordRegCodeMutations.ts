import {useQueryClient} from '@tanstack/react-query';

import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {getRegCodeStatsCacheKeys} from '#src/Queries/Admin/AdminCacheKeys';
import {useTokenAuthMutation} from '#src/Queries/TokenAuthMutation';
import {type RegistrationCodeUserData, RegistrationCodeUserDataSchema} from '#src/Structs/AdminControllerStructs';

export const useAllocateDiscordRegCodeMutation = () => {
  const {apiGet} = useSwiftarrQueryClient();
  const queryClient = useQueryClient();

  const mutationFn = async (discordUsername: string) => {
    const response = await apiGet<RegistrationCodeUserData, undefined>(
      `/admin/regcodes/discord/allocate/${discordUsername}`,
      undefined,
      {schema: RegistrationCodeUserDataSchema},
    );
    return response.data;
  };

  return useTokenAuthMutation(mutationFn, {
    // Admin screens: exempt from the reducer pattern (rule 7.1), so success invalidates.
    onSuccess: () => {
      getRegCodeStatsCacheKeys().forEach(key => queryClient.invalidateQueries({queryKey: key}));
    },
  });
};
