import {useNavigation} from '@react-navigation/native';
import type {FormikHelpers} from 'formik';
import React from 'react';
import {Text} from 'react-native-paper';

import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {useUserUsernameMutation} from '#src/Queries/User/UserMutations';
import {useUserProfileQuery} from '#src/Queries/User/UserQueries';
import {ChangeUsernameScreenBase} from '#src/Screens/Settings/Account/ChangeUsernameScreenBase';
import type {ChangeUsernameFormValues} from '#src/Types/FormValues';

/**
 * Account-settings screen for changing the current user's own username.
 */
export const ChangeUsernameScreen = () => {
  const {data: profilePublicData} = useUserProfileQuery();
  const navigation = useNavigation();
  const usernameMutation = useUserUsernameMutation();
  const {setSnackbarPayload} = useSnackbar();

  /**
   * Submit a self-service username change. The mutation hook updates the cached profile and whoami.
   */
  const onSubmit = (values: ChangeUsernameFormValues, helper: FormikHelpers<ChangeUsernameFormValues>) => {
    usernameMutation.mutate(
      {
        userUsernameData: values,
      },
      {
        onSuccess: () => {
          setSnackbarPayload({message: 'Successfully changed username!'});
          navigation.goBack();
        },
        onSettled: () => {
          helper.setSubmitting(false);
        },
      },
    );
  };

  if (!profilePublicData) {
    return (
      <AppView>
        <LoadingView />
      </AppView>
    );
  }

  return (
    <ChangeUsernameScreenBase currentUsername={profilePublicData.header.username} onSubmit={onSubmit}>
      <PaddedContentView>
        <Text>To prevent abuse, you're only allowed to change your username once per day. Choose wisely!</Text>
      </PaddedContentView>
    </ChangeUsernameScreenBase>
  );
};
