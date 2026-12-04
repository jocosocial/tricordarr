import {useTokenAuthQuery} from '#src/Queries/TokenAuthQuery';
import {type SettingsAdminData, SettingsAdminDataSchema} from '#src/Structs/AdminControllerStructs';

export const useAdminSettingsQuery = (options = {}) => {
  return useTokenAuthQuery<SettingsAdminData>('/admin/serversettings', {...options, schema: SettingsAdminDataSchema});
};
