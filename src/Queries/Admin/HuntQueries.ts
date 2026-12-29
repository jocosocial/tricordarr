import {getHuntAdminEndpoint} from '#src/Queries/Hunts/HuntCacheKeys';
import {useTokenAuthQuery} from '#src/Queries/TokenAuthQuery';
import {type HuntData, HuntDataSchema} from '#src/Structs/ControllerStructs';

export const useHuntAdminQuery = ({huntID}: {huntID: string}, options = {}) => {
  return useTokenAuthQuery<HuntData>(getHuntAdminEndpoint(huntID), {...options, schema: HuntDataSchema});
};
