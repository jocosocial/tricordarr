import {getHuntAdminEndpoint, HUNT_LIST_ENDPOINT} from '#src/Queries/Hunts/HuntCacheKeys';
import {useTokenAuthQuery} from '#src/Queries/TokenAuthQuery';
import {type HuntData, HuntDataSchema, type HuntListData, HuntListDataSchema} from '#src/Structs/ControllerStructs';

export const useHuntsQuery = (options = {}) => {
  return useTokenAuthQuery<HuntListData>(HUNT_LIST_ENDPOINT, {...options, schema: HuntListDataSchema});
};

export const useHuntAdminQuery = ({huntID}: {huntID: string}, options = {}) => {
  return useTokenAuthQuery<HuntData>(getHuntAdminEndpoint(huntID), {...options, schema: HuntDataSchema});
};
