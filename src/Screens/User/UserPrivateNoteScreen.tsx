import type {StackScreenProps} from '@react-navigation/stack';
import {useQueryClient} from '@tanstack/react-query';
import type {FormikHelpers} from 'formik';
import React from 'react';
import {Text} from 'react-native-paper';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {UserNoteForm} from '#src/Components/Forms/User/UserNoteForm';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {UserHeaderHelpers} from '#src/Helpers/Structs/ControllerStructsHelpers';
import {CommonStackComponents, type CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useUserNoteCreateMutation, useUserNoteDeleteMutation} from '#src/Queries/Users/UserNoteMutations';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';
import type {UserNoteFormValues} from '#src/Types/FormValues';

type Props = StackScreenProps<CommonStackParamList, CommonStackComponents.userPrivateNoteScreen>;

export const UserPrivateNoteScreen = (props: Props) => {
  return (
    <PreRegistrationScreen helpScreen={CommonStackComponents.userProfilesHelpScreen}>
      <DisabledFeatureScreen feature={SwiftarrFeature.users} urlPath={`/user/${props.route.params.user.header.userID}`}>
        <UserPrivateNoteScreenInner {...props} />
      </DisabledFeatureScreen>
    </PreRegistrationScreen>
  );
};

const UserPrivateNoteScreenInner = ({route, navigation}: Props) => {
  const createMutation = useUserNoteCreateMutation();
  const deleteMutation = useUserNoteDeleteMutation();
  const initialValues: UserNoteFormValues = {
    note: route.params.user.note || '',
  };
  const queryClient = useQueryClient();
  const {theme} = useAppTheme();
  const onSubmit = (values: UserNoteFormValues, helpers: FormikHelpers<UserNoteFormValues>) => {
    helpers.setSubmitting(true);
    createMutation.mutate(
      {
        userID: route.params.user.header.userID,
        noteData: values,
      },
      {
        onSuccess: () => {
          const invalidations = UserHeaderHelpers.getCacheKeys(route.params.user.header).map(key => {
            return queryClient.invalidateQueries({queryKey: key});
          });
          void Promise.all(invalidations);
          navigation.goBack();
        },
        onSettled: () => helpers.setSubmitting(false),
      },
    );
  };
  const handleDelete = () => {
    deleteMutation.mutate(
      {
        userID: route.params.user.header.userID,
      },
      {
        onSuccess: async () => {
          const invalidations = UserHeaderHelpers.getCacheKeys(route.params.user.header).map(key => {
            return queryClient.invalidateQueries({queryKey: key});
          });
          await Promise.all(invalidations);
          navigation.goBack();
        },
      },
    );
  };
  return (
    <AppView>
      <ScrollingContentView>
        <PaddedContentView>
          <Text>Add a note about this user, visible only to you.</Text>
        </PaddedContentView>
        <UserNoteForm initialValues={initialValues} onSubmit={onSubmit} />
        {route.params.user.note && (
          <PaddedContentView>
            <PrimaryActionButton
              testID={'delete-button'}
              buttonColor={theme.colors.twitarrNegativeButton}
              disabled={deleteMutation.isPending}
              isLoading={deleteMutation.isPending}
              onPress={handleDelete}
              buttonText={'Delete'}
            />
          </PaddedContentView>
        )}
      </ScrollingContentView>
    </AppView>
  );
};
