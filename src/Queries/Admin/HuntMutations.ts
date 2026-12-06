import {useQueryClient} from '@tanstack/react-query';

import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {getHuntAdminCacheKeys} from '#src/Queries/Admin/AdminCacheKeys';
import {useTokenAuthMutation} from '#src/Queries/TokenAuthMutation';
import type {HuntCreateData, HuntPatchData, HuntPuzzlePatchData} from '#src/Structs/AdminControllerStructs';

export const useCreateHuntMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const queryClient = useQueryClient();

  const mutationFn = async (data: HuntCreateData) => {
    return await apiPost('/hunts/create', data);
  };

  return useTokenAuthMutation(mutationFn, {
    // Admin screens: exempt from the reducer pattern (rule 7.1), so success invalidates.
    onSuccess: () => {
      getHuntAdminCacheKeys().forEach(key => queryClient.invalidateQueries({queryKey: key}));
    },
  });
};

interface PatchHuntProps {
  huntID: string;
  data: HuntPatchData;
}

export const usePatchHuntMutation = () => {
  const {ServerQueryClient} = useSwiftarrQueryClient();
  const queryClient = useQueryClient();

  const mutationFn = async ({huntID, data}: PatchHuntProps) => {
    return await ServerQueryClient.patch(`/hunts/${huntID}`, data);
  };

  return useTokenAuthMutation(mutationFn, {
    // Admin screens: exempt from the reducer pattern (rule 7.1), so success invalidates.
    onSuccess: (_data, variables) => {
      getHuntAdminCacheKeys(variables.huntID).forEach(key => queryClient.invalidateQueries({queryKey: key}));
    },
  });
};

interface PatchPuzzleProps {
  puzzleID: string;
  huntID: string;
  data: HuntPuzzlePatchData;
}

export const usePatchHuntPuzzleMutation = () => {
  const {ServerQueryClient} = useSwiftarrQueryClient();
  const queryClient = useQueryClient();

  const mutationFn = async ({puzzleID, data}: PatchPuzzleProps) => {
    return await ServerQueryClient.patch(`/hunts/puzzles/${puzzleID}`, data);
  };

  return useTokenAuthMutation(mutationFn, {
    // Admin screens: exempt from the reducer pattern (rule 7.1), so success invalidates.
    onSuccess: (_data, variables) => {
      getHuntAdminCacheKeys(variables.huntID).forEach(key => queryClient.invalidateQueries({queryKey: key}));
    },
  });
};

export const useDeleteHuntMutation = () => {
  const {apiDelete} = useSwiftarrQueryClient();
  const queryClient = useQueryClient();

  const mutationFn = async (huntID: string) => {
    return await apiDelete(`/hunts/${huntID}`);
  };

  return useTokenAuthMutation(mutationFn, {
    // Admin screens: exempt from the reducer pattern (rule 7.1), so success invalidates.
    onSuccess: () => {
      getHuntAdminCacheKeys().forEach(key => queryClient.invalidateQueries({queryKey: key}));
    },
  });
};
