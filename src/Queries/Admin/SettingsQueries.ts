import {ADMIN_SERVER_SETTINGS_ENDPOINT} from '#src/Queries/Admin/AdminCacheKeys';
import {useTokenAuthQuery} from '#src/Queries/TokenAuthQuery';
import {type SettingsAdminData, SettingsAdminDataSchema} from '#src/Structs/AdminControllerStructs';

export const useAdminSettingsQuery = (options = {}) => {
  return useTokenAuthQuery<SettingsAdminData>(ADMIN_SERVER_SETTINGS_ENDPOINT, {
    ...options,
    schema: SettingsAdminDataSchema,
  });
};
