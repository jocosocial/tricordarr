import {ADMIN_ROLLUP_ENDPOINT} from '#src/Queries/Admin/AdminCacheKeys';
import {useTokenAuthQuery} from '#src/Queries/TokenAuthQuery';
import {type ServerRollupData, ServerRollupDataSchema} from '#src/Structs/AdminControllerStructs';

export const useAdminRollupQuery = (options = {}) => {
  return useTokenAuthQuery<ServerRollupData>(ADMIN_ROLLUP_ENDPOINT, {...options, schema: ServerRollupDataSchema});
};
