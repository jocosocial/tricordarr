import type {StackScreenProps} from '@react-navigation/stack';
import type {FormikHelpers} from 'formik';
import React, {useCallback, useEffect, useMemo} from 'react';
import {View} from 'react-native';
import {Item} from 'react-navigation-header-buttons';

import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {UserProfileForm} from '#src/Components/Forms/User/UserProfileForm';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {LoadGateView} from '#src/Components/Views/Static/LoadGateView';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import type {DinnerTeam} from '#src/Enums/DinnerTeam';
import {AppIcons} from '#src/Enums/Icons';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {profilePublicDataFromUpload} from '#src/Libraries/Moderation/Content';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useProfileModerationQuery} from '#src/Queries/Moderation/ModerationQueries';
import {useUserProfileMutation} from '#src/Queries/User/UserProfileMutations';
import {useUserProfileQuery} from '#src/Queries/User/UserQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import type {ProfilePublicData, UserProfileUploadData} from '#src/Structs/ControllerStructs';
import type {UserProfileFormValues} from '#src/Types/FormValues';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.editUserProfileScreen>;

/**
 * Edit screen for a user profile: the signed-in user's own, or another user's when `userID` is given, which is
 * how a moderator edits one. Loads the profile itself, so the screen can open from a link as well as from another
 * screen. Another user's profile loads from the moderation payload, which holds the real, unmasked values.
 */
export const UserProfileEditScreen = (props: Props) => {
  const {currentUserID} = useSession();
  const userID = props.route.params?.userID;
  const Loader =
    userID !== undefined && userID !== currentUserID ? UserProfileEditModerationLoader : UserProfileEditSelfLoader;
  return (
    <DisabledFeatureScreen
      feature={SwiftarrFeature.users}
      urlPath={userID !== undefined ? `/profile/edit/${userID}` : '/profile/edit'}>
      <Loader {...props} />
    </DisabledFeatureScreen>
  );
};

/**
 * Loads the signed-in user's own profile and renders the edit form.
 */
const UserProfileEditSelfLoader = (props: Props) => {
  const {data, error, refetch} = useUserProfileQuery();
  return (
    <LoadGateView data={data} error={error} refetch={refetch} errorMessage={'Unable to load your profile.'}>
      {user => <UserProfileEditScreenInner {...props} user={user} />}
    </LoadGateView>
  );
};

/**
 * Loads another user's profile from the moderation payload and renders the edit form.
 */
const UserProfileEditModerationLoader = (props: Props) => {
  const {data, error, refetch} = useProfileModerationQuery(props.route.params?.userID ?? '');
  const user = useMemo(() => (data ? profilePublicDataFromUpload(data.profile) : undefined), [data]);
  return (
    <LoadGateView
      data={user}
      error={error ?? (data && !user ? new Error('Profile has no header') : null)}
      refetch={refetch}
      errorMessage={'Unable to load this profile.'}>
      {loaded => <UserProfileEditScreenInner {...props} user={loaded} />}
    </LoadGateView>
  );
};

const UserProfileEditScreenInner = ({navigation, user}: Props & {user: ProfilePublicData}) => {
  const openPath = useOpenPath();
  const profileMutation = useUserProfileMutation();
  const {currentUserID} = useSession();
  const isSelf = user.header.userID === currentUserID;
  const initialValues: UserProfileFormValues = {
    displayName: user.header.displayName || '',
    realName: user.realName,
    preferredPronoun: user.header.preferredPronoun || '',
    homeLocation: user.homeLocation,
    roomNumber: user.roomNumber,
    email: user.email,
    message: user.message,
    about: user.about,
    dinnerTeam: user.dinnerTeam || '',
    discordUsername: user.discordUsername || '',
  };

  const getNavButtons = useCallback(() => {
    return (
      <View>
        <MaterialHeaderButtons>
          <Item title={'Help'} iconName={AppIcons.help} onPress={() => openPath(AppPaths.userProfileSelfHelp())} />
        </MaterialHeaderButtons>
      </View>
    );
  }, [openPath]);

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  const onSubmit = (values: UserProfileFormValues, helpers: FormikHelpers<UserProfileFormValues>) => {
    helpers.setSubmitting(true);
    const postData: UserProfileUploadData = {
      displayName: values.displayName,
      realName: values.realName,
      homeLocation: values.homeLocation,
      roomNumber: values.roomNumber,
      email: values.email,
      message: values.message,
      about: values.about,
      preferredPronoun: values.preferredPronoun,
      ...(values.dinnerTeam ? {dinnerTeam: values.dinnerTeam as DinnerTeam} : undefined),
      discordUsername: values.discordUsername,
      header: user.header,
    };
    profileMutation.mutate(
      {
        profileData: postData,
        userID: isSelf ? undefined : user.header.userID,
      },
      {
        onSettled: () => helpers.setSubmitting(false),
        onSuccess: () => navigation.goBack(),
      },
    );
  };

  return (
    <AppView>
      <ScrollingContentView isStack={true}>
        <UserProfileForm initialValues={initialValues} onSubmit={onSubmit} />
      </ScrollingContentView>
    </AppView>
  );
};
