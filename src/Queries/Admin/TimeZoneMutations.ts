import {useQueryClient} from '@tanstack/react-query';

import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {getTimeZoneChangesCacheKeys} from '#src/Queries/Admin/AdminCacheKeys';
import {useTokenAuthMutation} from '#src/Queries/TokenAuthMutation';

export const useReloadTimeZoneDataMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const queryClient = useQueryClient();

  const mutationFn = async () => {
    return await apiPost('/admin/timezonechanges/reloadtzdata');
  };

  return useTokenAuthMutation(mutationFn, {
    // Admin screens: exempt from the reducer pattern (rule 7.1), so success invalidates.
    onSuccess: () => {
      getTimeZoneChangesCacheKeys().forEach(key => queryClient.invalidateQueries({queryKey: key}));
    },
  });
};
