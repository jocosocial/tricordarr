import {useQueryClient} from '@tanstack/react-query';

import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {SettingsAdminDataHelpers} from '#src/Helpers/Structs/AdminControllerStructsHelpers';
import {UserNotificationDataHelpers} from '#src/Helpers/Structs/ControllerStructsHelpers';
import {useTokenAuthMutation} from '#src/Queries/TokenAuthMutation';
import type {SettingsUpdateData} from '#src/Structs/AdminControllerStructs';

export const useAdminSettingsUpdateMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const queryClient = useQueryClient();

  const mutationFn = async (settings: SettingsUpdateData) => {
    return await apiPost('/admin/serversettings/update', settings);
  };

  return useTokenAuthMutation(mutationFn, {
    onSuccess: () => {
      SettingsAdminDataHelpers.getCacheKeys()
        .concat(UserNotificationDataHelpers.getCacheKeys())
        .forEach(key => queryClient.invalidateQueries({queryKey: key}));
    },
  });
};
