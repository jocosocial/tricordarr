import {useQueryClient} from '@tanstack/react-query';

import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {RegistrationCodeStatsDataHelpers} from '#src/Helpers/Structs/AdminControllerStructsHelpers';
import {useTokenAuthMutation} from '#src/Queries/TokenAuthMutation';
import {RegistrationCodeUserData} from '#src/Structs/AdminControllerStructs';

export const useAllocateDiscordRegCodeMutation = () => {
  const {apiGet} = useSwiftarrQueryClient();
  const queryClient = useQueryClient();

  const mutationFn = async (discordUsername: string) => {
    const response = await apiGet<RegistrationCodeUserData, undefined>(
      `/admin/regcodes/discord/allocate/${discordUsername}`,
    );
    return response.data;
  };

  return useTokenAuthMutation(mutationFn, {
    onSuccess: () => {
      RegistrationCodeStatsDataHelpers.getCacheKeys().forEach(key => queryClient.invalidateQueries({queryKey: key}));
    },
  });
};
