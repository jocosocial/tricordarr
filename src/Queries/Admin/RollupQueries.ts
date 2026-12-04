import {useTokenAuthQuery} from '#src/Queries/TokenAuthQuery';
import {ServerRollupData, ServerRollupDataSchema} from '#src/Structs/AdminControllerStructs';

export const useAdminRollupQuery = (options = {}) => {
  return useTokenAuthQuery<ServerRollupData>('/admin/rollup', {...options, schema: ServerRollupDataSchema});
};
