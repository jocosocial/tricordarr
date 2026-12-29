import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {useUserCacheReducer} from '#src/Hooks/User/useUserCacheReducer';
import type {BulkActionProps} from '#src/Libraries/BulkAction';
import {useTokenAuthMutation} from '#src/Queries/TokenAuthMutation';
import type {UserHeader} from '#src/Structs/ControllerStructs';

interface UserBlockMutationProps extends BulkActionProps {
  /** The user being blocked or unblocked. The reducer needs the whole header to insert into the block list. */
  header: UserHeader;
  action: 'block' | 'unblock';
}

/**
 * Block or unblock a user. A confirmed action, not an optimistic one (a block or mute that the server
 * refused must not look applied), so the hook updates the block list in onSuccess. It lives on the hook
 * rather than in per-call callbacks so the write still lands if the caller unmounts mid-request.
 */
export const useUserBlockMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const {addRelation, removeRelation} = useUserCacheReducer();

  const queryHandler = async ({header, action}: UserBlockMutationProps) => {
    return await apiPost(`/users/${header.userID}/${action}`);
  };

  return useTokenAuthMutation(queryHandler, {
    onSuccess: (_response, {header, action}) => {
      if (action === 'block') {
        addRelation('block', header);
      } else {
        removeRelation('block', header);
      }
    },
  });
};
