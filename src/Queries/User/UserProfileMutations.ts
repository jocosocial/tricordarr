import {useQueryClient} from '@tanstack/react-query';

import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {useUserCacheReducer} from '#src/Hooks/User/useUserCacheReducer';
import {getUserProfileModerationEndpoint} from '#src/Queries/Moderation/ModerationCacheKeys';
import {useTokenAuthMutation} from '#src/Queries/TokenAuthMutation';
import {USER_PROFILE_ENDPOINT} from '#src/Queries/User/UserCacheKeys';
import {
  type ProfilePublicData,
  ProfilePublicDataSchema,
  type UserProfileUploadData,
} from '#src/Structs/ControllerStructs';

interface userProfileHandlerProps {
  userID?: string;
  profileData: UserProfileUploadData;
}

/**
 * Edit a profile: the current user's own, or another user's when a moderator passes `userID`. The
 * response is written to the profile caches in onSuccess.
 */
export const useUserProfileMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const queryClient = useQueryClient();
  const {updateProfile} = useUserCacheReducer();

  const userProfileHandler = async ({userID, profileData}: userProfileHandlerProps) => {
    const endpoint = userID === undefined ? USER_PROFILE_ENDPOINT : `/user/${userID}/profile`;
    return await apiPost<ProfilePublicData, UserProfileUploadData>(endpoint, profileData, {
      schema: ProfilePublicDataSchema,
    });
  };

  return useTokenAuthMutation(userProfileHandler, {
    onSuccess: async response => {
      updateProfile(response.data);
      // Server-generated payload (rule 7.1): the moderation view of this profile cannot be built locally.
      await queryClient.invalidateQueries({queryKey: [getUserProfileModerationEndpoint(response.data.header.userID)]});
    },
  });
};
