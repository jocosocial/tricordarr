import {useTokenAuthQuery} from '#src/Queries/TokenAuthQuery';
import {HuntData, HuntDataSchema, HuntListData, HuntListDataSchema} from '#src/Structs/ControllerStructs';

export const useHuntsQuery = (options = {}) => {
  return useTokenAuthQuery<HuntListData>('/hunts', {...options, schema: HuntListDataSchema});
};

export const useHuntAdminQuery = ({huntID}: {huntID: string}, options = {}) => {
  return useTokenAuthQuery<HuntData>(`/hunts/${huntID}/admin`, {...options, schema: HuntDataSchema});
};
