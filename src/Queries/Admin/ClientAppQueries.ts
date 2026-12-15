import {z} from 'zod';

import {STALE} from '#src/Libraries/Time/Time';
import {ADMIN_CLIENT_APPS_ENDPOINT, getAdminClientAppEndpoint} from '#src/Queries/Admin/AdminCacheKeys';
import {useOpenQuery} from '#src/Queries/OpenQuery';
import {type ClientAppData, ClientAppDataSchema} from '#src/Structs/AdminControllerStructs';

/**
 * Retrieve the list of client apps, sorted by the server on `sortName`. Swiftarr serves it without auth.
 */
export const useClientAppsQuery = (options = {}) => {
  return useOpenQuery<ClientAppData[]>(ADMIN_CLIENT_APPS_ENDPOINT, {
    schema: z.array(ClientAppDataSchema),
    staleTime: STALE.MINUTES.FIVE,
    ...options,
  });
};

/**
 * Retrieve one client app. Disabled while `clientAppID` is undefined, which is how the create screen skips it.
 */
export const useClientAppQuery = (clientAppID?: string) => {
  return useOpenQuery<ClientAppData>(getAdminClientAppEndpoint(clientAppID ?? ''), {
    schema: ClientAppDataSchema,
    staleTime: STALE.MINUTES.FIVE,
    enabled: clientAppID !== undefined,
  });
};
