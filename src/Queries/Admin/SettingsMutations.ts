import {useQueryClient} from '@tanstack/react-query';

import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {ADMIN_SERVER_SETTINGS_ENDPOINT, getServerSettingsCacheKeys} from '#src/Queries/Admin/AdminCacheKeys';
import {getNotificationCacheKeys} from '#src/Queries/Alert/NotificationCacheKeys';
import {useTokenAuthMutation} from '#src/Queries/TokenAuthMutation';
import type {SettingsUpdateData} from '#src/Structs/AdminControllerStructs';

export const useAdminSettingsUpdateMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const queryClient = useQueryClient();

  const mutationFn = async (settings: SettingsUpdateData) => {
    return await apiPost(`${ADMIN_SERVER_SETTINGS_ENDPOINT}/update`, settings);
  };

  return useTokenAuthMutation(mutationFn, {
    // Admin screens: exempt from the reducer pattern (rule 7.1), so success invalidates.
    onSuccess: () => {
      getServerSettingsCacheKeys()
        .concat(getNotificationCacheKeys())
        .forEach(key => queryClient.invalidateQueries({queryKey: key}));
    },
  });
};
