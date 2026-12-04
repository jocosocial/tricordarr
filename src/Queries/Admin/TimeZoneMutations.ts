import {useQueryClient} from '@tanstack/react-query';

import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {TimeZoneChangeDataHelpers} from '#src/Helpers/Structs/AdminControllerStructsHelpers';
import {useTokenAuthMutation} from '#src/Queries/TokenAuthMutation';

export const useReloadTimeZoneDataMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const queryClient = useQueryClient();

  const mutationFn = async () => {
    return await apiPost('/admin/timezonechanges/reloadtzdata');
  };

  return useTokenAuthMutation(mutationFn, {
    onSuccess: () => {
      TimeZoneChangeDataHelpers.getCacheKeys().forEach(key => queryClient.invalidateQueries({queryKey: key}));
    },
  });
};
