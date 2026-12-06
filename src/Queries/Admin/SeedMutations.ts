import {useQueryClient} from '@tanstack/react-query';

import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {getBoardgameCacheKeys} from '#src/Queries/Boardgames/BoardgameCacheKeys';
import {getKaraokeCacheKeys} from '#src/Queries/Karaoke/KaraokeCacheKeys';
import {useTokenAuthMutation} from '#src/Queries/TokenAuthMutation';

export const useReloadKaraokeMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const queryClient = useQueryClient();

  const mutationFn = async () => {
    return await apiPost('/karaoke/reload');
  };

  return useTokenAuthMutation(mutationFn, {
    // Admin screens: exempt from the reducer pattern (rule 7.1). A reload replaces the whole table.
    onSuccess: () => {
      getKaraokeCacheKeys().forEach(key => queryClient.invalidateQueries({queryKey: key}));
    },
  });
};

export const useReloadBoardgamesMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const queryClient = useQueryClient();

  const mutationFn = async () => {
    return await apiPost('/boardgames/reload');
  };

  return useTokenAuthMutation(mutationFn, {
    // Admin screens: exempt from the reducer pattern (rule 7.1). A reload replaces the whole table.
    onSuccess: () => {
      getBoardgameCacheKeys().forEach(key => queryClient.invalidateQueries({queryKey: key}));
    },
  });
};

export const useReloadNotificationsMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();

  const mutationFn = async () => {
    return await apiPost('/admin/notifications/reload');
  };

  return useTokenAuthMutation(mutationFn);
};
