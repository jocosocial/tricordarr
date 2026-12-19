import {useSession} from '#src/Context/Contexts/SessionContext';
import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {useUserCacheReducer} from '#src/Hooks/User/useUserCacheReducer';
import {useTokenAuthMutation} from '#src/Queries/TokenAuthMutation';
import {type ImageUploadData, type UserHeader, UserHeaderSchema} from '#src/Structs/ControllerStructs';

/**
 * Upload the current user's avatar. The returned header's image is written to the profile caches in
 * onSuccess.
 */
export const useUserAvatarMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const {updateHeader} = useUserCacheReducer();

  const imageUploadHandler = async (imageUploadData: ImageUploadData) => {
    return await apiPost<UserHeader, ImageUploadData>('/user/image', imageUploadData, {schema: UserHeaderSchema});
  };

  return useTokenAuthMutation(imageUploadHandler, {
    onSuccess: response => {
      updateHeader(response.data.userID, {userImage: response.data.userImage});
    },
  });
};

/**
 * Remove an avatar: the current user's own, or another user's when `userID` is given. Swiftarr returns
 * no body, so onSuccess clears the image on that user's cached profiles.
 */
export const useUserImageDeleteMutation = () => {
  const {apiDelete} = useSwiftarrQueryClient();
  const {currentUserID} = useSession();
  const {updateHeader} = useUserCacheReducer();

  const imageDeleteHandler = async ({userID}: {userID?: string}) => {
    const endpoint = userID ? `/user/${userID}/image` : '/user/image';
    return await apiDelete(endpoint);
  };

  return useTokenAuthMutation(imageDeleteHandler, {
    onSuccess: (_response, {userID}) => {
      const targetUserID = userID ?? currentUserID;
      if (targetUserID) {
        updateHeader(targetUserID, {userImage: undefined});
      }
    },
  });
};
