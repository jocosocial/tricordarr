import {useTokenAuthQuery} from '#src/Queries/TokenAuthQuery';
import {type HuntData, HuntDataSchema, type HuntListData, HuntListDataSchema} from '#src/Structs/ControllerStructs';

export const useHuntsQuery = (options = {}) => {
  return useTokenAuthQuery<HuntListData>('/hunts', {...options, schema: HuntListDataSchema});
};

export const useHuntAdminQuery = ({huntID}: {huntID: string}, options = {}) => {
  return useTokenAuthQuery<HuntData>(`/hunts/${huntID}/admin`, {...options, schema: HuntDataSchema});
};
