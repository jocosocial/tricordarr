import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {useFezCacheReducer} from '#src/Hooks/Fez/useFezCacheReducer';
import {useTokenAuthMutation} from '#src/Queries/TokenAuthMutation';
import {type FezData, FezDataSchema} from '#src/Structs/ControllerStructs';

interface FezMembershipMutationProps {
  fezID: string;
  action: 'join' | 'unjoin';
}

/**
 * Joins or leaves a chat as the current user. The server decides the outcome (joined or waitlisted), so
 * onSuccess applies the returned fez to the caches. Leaving removes the chat from the cached lists, which
 * can unmount the calling row, so the write lives here rather than in a per-call callback.
 * POST /api/v3/fez/:id/join or /unjoin
 */
export const useFezMembershipMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const {updateMembership} = useFezCacheReducer();

  const queryHandler = async ({fezID, action}: FezMembershipMutationProps) => {
    return await apiPost<FezData>(`/fez/${fezID}/${action}`, undefined, {schema: FezDataSchema});
  };

  return useTokenAuthMutation(queryHandler, {
    onSuccess: (response, {fezID, action}) => updateMembership(fezID, response.data, action),
  });
};
