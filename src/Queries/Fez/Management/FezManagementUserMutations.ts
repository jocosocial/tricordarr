import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {useFezCacheReducer} from '#src/Hooks/Fez/useFezCacheReducer';
import {useTokenAuthMutation} from '#src/Queries/TokenAuthMutation';
import {type FezData, FezDataSchema} from '#src/Structs/ControllerStructs';

interface ParticipantMutationProps {
  fezID: string;
  userID: string;
  action: 'add' | 'remove';
}

/**
 * Adds or removes another user from a chat. onSuccess applies the returned fez to the caches.
 * POST /api/v3/fez/:id/user/:userID/add or /remove
 */
export const useFezParticipantMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const {updateMembership} = useFezCacheReducer();

  const queryHandler = async ({fezID, userID, action}: ParticipantMutationProps) => {
    return await apiPost<FezData>(`/fez/${fezID}/user/${userID}/${action}`, undefined, {schema: FezDataSchema});
  };

  return useTokenAuthMutation(queryHandler, {
    onSuccess: (response, {fezID}) => updateMembership(fezID, response.data),
  });
};
