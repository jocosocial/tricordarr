import type {StackScreenProps} from '@react-navigation/stack';
import React from 'react';

import {useSession} from '#src/Context/Contexts/SessionContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useUsersProfileQuery} from '#src/Queries/Users/UsersQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';
import {UserProfileScreenBase} from '#src/Screens/User/UserProfileScreenBase';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.userProfileScreen>;

export const UserProfileScreen = (props: Props) => {
  const {currentUserID} = useSession();
  // Swiftarr only allows pre-registration users to view their own profile.
  const isSelf = !!currentUserID && props.route.params.userID === currentUserID;
  return (
    <LoggedInScreen>
      <PreRegistrationScreen helpPath={AppPaths.userProfilesHelp()} allowed={isSelf}>
        <DisabledFeatureScreen feature={SwiftarrFeature.users} urlPath={'/profile'}>
          <UserProfileScreenInner {...props} />
        </DisabledFeatureScreen>
      </PreRegistrationScreen>
    </LoggedInScreen>
  );
};

const UserProfileScreenInner = ({route}: Props) => {
  const {data, refetch, isLoading} = useUsersProfileQuery(route.params.userID);

  // This used to have isLoading for each of the [useUserBlocksQuery, useUserMutesQuery,
  // useUserFavoritesQuery].
  // But just the isLoading. I have no idea why I did this. They used to be in the
  // UserRelationsProvider but I moved them so that they wouldn't get refetched
  // on app startup (potentially a bad thing in low network).

  return <UserProfileScreenBase data={data} refetch={refetch} isLoading={isLoading} />;
};
