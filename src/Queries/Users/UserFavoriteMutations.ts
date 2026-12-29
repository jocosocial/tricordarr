import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {useUserCacheReducer} from '#src/Hooks/User/useUserCacheReducer';
import {type BulkActionProps, getRollbackInvalidateOptions} from '#src/Libraries/BulkAction';
import {useTokenAuthMutation} from '#src/Queries/TokenAuthMutation';
import type {UserHeader} from '#src/Structs/ControllerStructs';

interface UserFavoriteMutationProps extends BulkActionProps {
  /** The user being (un)favorited. The reducer needs the whole header to insert into the favorites list. */
  header: UserHeader;
  action: 'favorite' | 'unfavorite';
}

/**
 * Favorite or unfavorite a user. Swiftarr returns no body, so the hook optimistically updates the
 * favorites list and the user's cached profile in onMutate, and in onError rolls that back and
 * invalidates. It lives on the hook rather than in per-call callbacks so the rollback still runs if
 * the caller unmounts mid-request (unfavoriting from the favorites list removes the row).
 */
export const useUserFavoriteMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const {updateFavorite, invalidateUser} = useUserCacheReducer();

  const queryHandler = async ({header, action}: UserFavoriteMutationProps) => {
    return await apiPost(`/users/${header.userID}/${action}`);
  };

  return useTokenAuthMutation(queryHandler, {
    onMutate: ({header, action}) => {
      updateFavorite(header, action === 'favorite');
    },
    onError: (_error, {header, action, isBulk}) => {
      updateFavorite(header, action !== 'favorite');
      void invalidateUser(header, ['favorite'], getRollbackInvalidateOptions({isBulk}));
    },
  });
};
