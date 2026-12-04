import {useTokenAuthQuery} from '#src/Queries/TokenAuthQuery';
import {SettingsAdminData, SettingsAdminDataSchema} from '#src/Structs/AdminControllerStructs';

export const useAdminSettingsQuery = (options = {}) => {
  return useTokenAuthQuery<SettingsAdminData>('/admin/serversettings', {...options, schema: SettingsAdminDataSchema});
};
