import {useQueryClient} from '@tanstack/react-query';

import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {fetchSchedVenues} from '#src/Libraries/Admin/SchedClient';
import {getAdminLocationCacheKeys} from '#src/Queries/Admin/AdminCacheKeys';
import {useTokenAuthMutation} from '#src/Queries/TokenAuthMutation';
import type {LocationUploadData} from '#src/Structs/AdminControllerStructs';
import {type LocationData, LocationDataSchema} from '#src/Structs/ControllerStructs';
import type {LocationSchedApplyQuery} from '#src/Structs/QueryStructs';

/** Refetches every cached location list, admin and public. */
const useInvalidateLocations = () => {
  const queryClient = useQueryClient();
  return () => {
    getAdminLocationCacheKeys().forEach(key => queryClient.invalidateQueries({queryKey: key}));
  };
};

/** Adds a custom location. The server answers 409 for a name and address that another location already has. */
export const useCreateLocationMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const invalidateLocations = useInvalidateLocations();

  const mutationFn = async (data: LocationUploadData) => {
    return await apiPost<LocationData, LocationUploadData>('/admin/locations/create', data, {
      schema: LocationDataSchema,
    });
  };

  return useTokenAuthMutation(mutationFn, {
    // Admin screens: exempt from the reducer pattern (rule 7.1), so success invalidates.
    onSuccess: invalidateLocations,
  });
};

interface EditLocationProps {
  locationID: string;
  data: LocationUploadData;
}

/**
 * Edits a location. The name and address of a location that came from Sched can't change, only `isHidden`.
 */
export const useEditLocationMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const invalidateLocations = useInvalidateLocations();

  const mutationFn = async ({locationID, data}: EditLocationProps) => {
    return await apiPost<LocationData, LocationUploadData>(`/admin/locations/${locationID}/update`, data, {
      schema: LocationDataSchema,
    });
  };

  return useTokenAuthMutation(mutationFn, {
    // Admin screens: exempt from the reducer pattern (rule 7.1), so success invalidates.
    onSuccess: invalidateLocations,
  });
};

/** Deletes a location. A Sched location returns with the next Sched load unless it is hidden instead. */
export const useDeleteLocationMutation = () => {
  const {apiDelete} = useSwiftarrQueryClient();
  const invalidateLocations = useInvalidateLocations();

  const mutationFn = async (locationID: string) => {
    return await apiDelete(`/admin/locations/${locationID}`);
  };

  return useTokenAuthMutation(mutationFn, {
    // Admin screens: exempt from the reducer pattern (rule 7.1), so success invalidates.
    onSuccess: invalidateLocations,
  });
};

/**
 * Has the server load its venue list from Sched and apply it. Only values that differ from the server's
 * defaults are sent: every skip flag is off unless asked for.
 */
export const useLocationSchedApplyMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const invalidateLocations = useInvalidateLocations();

  const mutationFn = async ({skipNew, skipDiff, skipDelete}: LocationSchedApplyQuery) => {
    const params: LocationSchedApplyQuery = {
      ...(skipNew && {skipNew: true}),
      ...(skipDiff && {skipDiff: true}),
      ...(skipDelete && {skipDelete: true}),
    };
    return await apiPost('/admin/locations/sched/apply', undefined, {params});
  };

  return useTokenAuthMutation(mutationFn, {
    // Admin screens: exempt from the reducer pattern (rule 7.1), so success invalidates. A sync can create,
    // edit and delete any Sched location, which can't be reconstructed client-side.
    onSuccess: invalidateLocations,
  });
};

/**
 * Has the server pull the venue list from the Sched API and stage it (`POST /admin/locations/sched/fetch`). Nothing
 * is applied until the admin verifies and applies it.
 */
export const useLocationSchedFetchMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const invalidateLocations = useInvalidateLocations();

  const mutationFn = async () => {
    return await apiPost('/admin/locations/sched/fetch');
  };

  return useTokenAuthMutation(mutationFn, {
    // Admin screens: exempt from the reducer pattern (rule 7.1), so success invalidates. Staging returns no diff;
    // the server computes it for sched/verify, so refetch it.
    onSuccess: invalidateLocations,
  });
};

/**
 * Relays the venue list through this device: fetches it from the Sched API with the admin's stored key, then stages it
 * on the server (`POST /admin/locations/sched/upload`). For a ship network where the server cannot reach sched.com but
 * this device can. A Sched failure surfaces through the usual mutation error snackbar with a message that never
 * contains the key or the request URL.
 */
export const useLocationSchedRelayMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const invalidateLocations = useInvalidateLocations();

  const mutationFn = async ({baseUrl, apiKey}: {baseUrl: string; apiKey: string}) => {
    const venues = await fetchSchedVenues({baseUrl, apiKey});
    return await apiPost<void, unknown[]>('/admin/locations/sched/upload', venues);
  };

  return useTokenAuthMutation(mutationFn, {
    // Admin screens: exempt from the reducer pattern (rule 7.1), so success invalidates.
    onSuccess: invalidateLocations,
  });
};
