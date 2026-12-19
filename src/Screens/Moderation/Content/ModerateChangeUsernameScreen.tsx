import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {useQueryClient} from '@tanstack/react-query';
import type {FormikHelpers} from 'formik';
import React from 'react';
import {Text} from 'react-native-paper';

import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {LoadGateView} from '#src/Components/Views/Static/LoadGateView';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {AppPaths} from '#src/Libraries/AppPaths';
import {invalidateQueryKeys} from '#src/Libraries/QueryInvalidation';
import {
  type CommonStackComponents,
  type CommonStackParamList,
  useCommonStack,
} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {
  getModerationLogCacheKeys,
  getProfileModerationCacheKeys,
  getUserModerationEndpoint,
} from '#src/Queries/Moderation/ModerationCacheKeys';
import {useProfileModerationQuery} from '#src/Queries/Moderation/ModerationQueries';
import {useUserUsernameMutation} from '#src/Queries/User/UserMutations';
import {ModeratorFeatureScreen} from '#src/Screens/Checkpoint/ModeratorFeatureScreen';
import {ChangeUsernameScreenBase} from '#src/Screens/Settings/Account/ChangeUsernameScreenBase';
import type {ChangeUsernameFormValues} from '#src/Types/FormValues';

type Props = NativeStackScreenProps<CommonStackParamList, typeof CommonStackComponents.moderateChangeUsernameScreen>;

/**
 * Change another user's login username from a profile moderate screen.
 */
const ModerateChangeUsernameScreenInner = ({route}: Props) => {
  const {userID} = route.params;
  const {data, error, refetch} = useProfileModerationQuery(userID);
  const navigation = useCommonStack();
  const usernameMutation = useUserUsernameMutation();
  const queryClient = useQueryClient();
  const {setSnackbarPayload} = useSnackbar();

  /**
   * Submit a moderator username change. The mutation already writes the new username to the public
   * profile caches (updateUsername), so only the moderation views are refetched here. Rule 7.1: the
   * profile and user moderation views, the reports list (which embeds usernames) and the action log are
   * server-generated payloads.
   */
  const onSubmit = (values: ChangeUsernameFormValues, helper: FormikHelpers<ChangeUsernameFormValues>) => {
    usernameMutation.mutate(
      {
        userUsernameData: values,
        userID,
      },
      {
        onSuccess: async () => {
          await invalidateQueryKeys(
            queryClient,
            getProfileModerationCacheKeys(userID)
              .concat([[getUserModerationEndpoint(userID)]])
              .concat(getModerationLogCacheKeys()),
          );
          setSnackbarPayload({message: 'Successfully changed username!'});
          navigation.goBack();
        },
        onSettled: () => {
          helper.setSubmitting(false);
        },
      },
    );
  };

  // The user's current username comes from the moderation payload, so the screen can open from a link.
  return (
    <LoadGateView
      data={data?.profile.header?.username}
      error={error}
      refetch={refetch}
      errorMessage={'Unable to load this user.'}>
      {username => (
        <ChangeUsernameScreenBase currentUsername={username} onSubmit={onSubmit} helpPath={AppPaths.moderatorHelp()}>
          <PaddedContentView>
            <Text>
              If you change a user's username and don't tell them, they can't log in. Sending a seamail informing them
              of their new username is ineffective as they can't read it.
            </Text>
          </PaddedContentView>
          <PaddedContentView>
            <Text>
              If the user's standing next to you at the Help Desk, you can use this form to change the user's username.
            </Text>
          </PaddedContentView>
          <PaddedContentView>
            <Text>
              If the user's name is sorta offensive, it may be best to quarantine them and send them a seamail saying
              they need to change their username to get un-quarantined.
            </Text>
          </PaddedContentView>
          <PaddedContentView>
            <Text>
              If the user's name is really offensive to where they get banned, you can use this form to change their
              name which will update all their posts with their new (non-offensive) name.
            </Text>
          </PaddedContentView>
        </ChangeUsernameScreenBase>
      )}
    </LoadGateView>
  );
};

export const ModerateChangeUsernameScreen = (props: Props) => {
  return (
    <ModeratorFeatureScreen>
      <ModerateChangeUsernameScreenInner {...props} />
    </ModeratorFeatureScreen>
  );
};
