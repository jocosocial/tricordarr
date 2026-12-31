import type {StackScreenProps} from '@react-navigation/stack';
import type {FormikHelpers} from 'formik';
import React from 'react';
import {Text} from 'react-native-paper';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {UserNoteForm} from '#src/Components/Forms/User/UserNoteForm';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {LoadGateView} from '#src/Components/Views/Static/LoadGateView';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {AppPaths} from '#src/Libraries/AppPaths';
import {leaveWithoutAsking} from '#src/Libraries/UnsavedWork';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useUserNoteCreateMutation, useUserNoteDeleteMutation} from '#src/Queries/Users/UserNoteMutations';
import {useUsersProfileQuery} from '#src/Queries/Users/UsersQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';
import type {ProfilePublicData} from '#src/Structs/ControllerStructs';
import type {UserNoteFormValues} from '#src/Types/FormValues';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.userPrivateNoteScreen>;

export const UserPrivateNoteScreen = (props: Props) => {
  return (
    <PreRegistrationScreen helpPath={AppPaths.userProfilesHelp()}>
      <DisabledFeatureScreen feature={SwiftarrFeature.users} urlPath={`/user/${props.route.params.userID}`}>
        <UserPrivateNoteLoader {...props} />
      </DisabledFeatureScreen>
    </PreRegistrationScreen>
  );
};

/**
 * Loads the user's profile by ID, from the cache the profile screen filled, for their current note.
 */
const UserPrivateNoteLoader = (props: Props) => {
  const {data, error, refetch} = useUsersProfileQuery(props.route.params.userID);
  return (
    <LoadGateView data={data} error={error} refetch={refetch} errorMessage={'Unable to load this profile.'}>
      {user => <UserPrivateNoteScreenInner {...props} user={user} />}
    </LoadGateView>
  );
};

const UserPrivateNoteScreenInner = ({navigation, user}: Props & {user: ProfilePublicData}) => {
  const createMutation = useUserNoteCreateMutation();
  const deleteMutation = useUserNoteDeleteMutation();
  const initialValues: UserNoteFormValues = {
    note: user.note || '',
  };
  const {theme} = useAppTheme();
  const onSubmit = (values: UserNoteFormValues, helpers: FormikHelpers<UserNoteFormValues>) => {
    helpers.setSubmitting(true);
    createMutation.mutate(
      {
        userID: user.header.userID,
        noteData: values,
      },
      {
        onSuccess: () => navigation.goBack(),
        onSettled: () => helpers.setSubmitting(false),
      },
    );
  };
  const handleDelete = () => {
    deleteMutation.mutate(
      {
        userID: user.header.userID,
      },
      {
        onSuccess: () => {
          leaveWithoutAsking();
          navigation.goBack();
        },
      },
    );
  };
  return (
    <AppView>
      <ScrollingContentView isStack={true}>
        <PaddedContentView padTop={true}>
          <Text>Add a note about this user, visible only to you.</Text>
        </PaddedContentView>
        <UserNoteForm initialValues={initialValues} onSubmit={onSubmit} />
        {user.note && (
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
