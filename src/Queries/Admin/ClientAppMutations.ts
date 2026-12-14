import {useQueryClient} from '@tanstack/react-query';

import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {getAdminClientAppCacheKeys} from '#src/Queries/Admin/AdminCacheKeys';
import {useTokenAuthMutation} from '#src/Queries/TokenAuthMutation';
import {type ClientAppData, ClientAppDataSchema, type ClientAppUploadData} from '#src/Structs/AdminControllerStructs';

/**
 * Creates a client app.
 */
export const useCreateClientAppMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const queryClient = useQueryClient();

  const mutationFn = async (data: ClientAppUploadData) => {
    return await apiPost<ClientAppData, ClientAppUploadData>('/admin/clients/create', data, {
      schema: ClientAppDataSchema,
    });
  };

  return useTokenAuthMutation(mutationFn, {
    // Admin screens: exempt from the reducer pattern (rule 7.1), so success invalidates.
    onSuccess: () => {
      getAdminClientAppCacheKeys().forEach(key => queryClient.invalidateQueries({queryKey: key}));
    },
  });
};

interface EditClientAppProps {
  clientAppID: string;
  data: ClientAppUploadData;
}

/**
 * Replaces every field of a client app. Fields left out of `data` are cleared.
 */
export const useEditClientAppMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const queryClient = useQueryClient();

  const mutationFn = async ({clientAppID, data}: EditClientAppProps) => {
    return await apiPost<ClientAppData, ClientAppUploadData>(`/admin/clients/${clientAppID}/update`, data, {
      schema: ClientAppDataSchema,
    });
  };

  return useTokenAuthMutation(mutationFn, {
    // Admin screens: exempt from the reducer pattern (rule 7.1), so success invalidates.
    onSuccess: (_response, {clientAppID}) => {
      getAdminClientAppCacheKeys(clientAppID).forEach(key => queryClient.invalidateQueries({queryKey: key}));
    },
  });
};

/**
 * Deletes a client app.
 */
export const useDeleteClientAppMutation = () => {
  const {apiDelete} = useSwiftarrQueryClient();
  const queryClient = useQueryClient();

  const mutationFn = async (clientAppID: string) => {
    return await apiDelete(`/admin/clients/${clientAppID}`);
  };

  return useTokenAuthMutation(mutationFn, {
    // Admin screens: exempt from the reducer pattern (rule 7.1), so success invalidates.
    onSuccess: (_response, clientAppID) => {
      getAdminClientAppCacheKeys(clientAppID).forEach(key => queryClient.invalidateQueries({queryKey: key}));
    },
  });
};
