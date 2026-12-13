import type {StackScreenProps} from '@react-navigation/stack';
import React from 'react';

import {LoadGateView} from '#src/Components/Views/Static/LoadGateView';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {CommonStackComponents, type CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useUsersHeaderQuery} from '#src/Queries/Users/UsersQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';
import {ForumPostScreenBase} from '#src/Screens/Forum/Post/ForumPostScreenBase';

type Props = StackScreenProps<CommonStackParamList, CommonStackComponents.forumPostUserScreen>;

export const ForumPostUserScreen = (props: Props) => {
  return (
    <PreRegistrationScreen helpScreen={CommonStackComponents.forumHelpScreen}>
      <DisabledFeatureScreen
        feature={SwiftarrFeature.forums}
        urlPath={`/forumpost/search?creatorid=${props.route.params.userID}`}>
        <ForumPostUserScreenInner {...props} />
      </DisabledFeatureScreen>
    </PreRegistrationScreen>
  );
};

/**
 * Loads the user's header by ID, from the cache the caller seeded, then renders the list of their posts.
 */
const ForumPostUserScreenInner = ({route}: Props) => {
  const {data, error, refetch} = useUsersHeaderQuery(route.params.userID);
  return (
    <LoadGateView data={data} error={error} refetch={refetch} errorMessage={'Unable to load this user.'}>
      {user => (
        <ForumPostScreenBase
          refreshOnUserNotification={true}
          queryParams={{creatorid: user.userID}}
          title={`Posts by @${user.username}`}
        />
      )}
    </LoadGateView>
  );
};
