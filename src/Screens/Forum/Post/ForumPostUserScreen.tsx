import type {StackScreenProps} from '@react-navigation/stack';
import React from 'react';

import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {useRouteParamsValue} from '#src/Hooks/UI/useRouteParams';
import {AppPaths} from '#src/Libraries/AppPaths';
import {ForumUserParamsSchema} from '#src/Navigation/RouteParams/ForumRouteParams';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useUsersHeaderQuery} from '#src/Queries/Users/UsersQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';
import {RouteParamsScreen} from '#src/Screens/Checkpoint/RouteParamsScreen';
import {ForumPostScreenBase} from '#src/Screens/Forum/Post/ForumPostScreenBase';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.forumPostUserScreen>;

/**
 * The posts written by one user. Wraps the list in the route-params gate.
 */
export const ForumPostUserScreen = (props: Props) => {
  return (
    <PreRegistrationScreen helpPath={AppPaths.forumHelp()}>
      <RouteParamsScreen
        schema={ForumUserParamsSchema}
        urlPath={`/forumpost/search?creatorid=${props.route.params.userID}`}>
        <DisabledFeatureScreen
          feature={SwiftarrFeature.forums}
          urlPath={`/forumpost/search?creatorid=${props.route.params.userID}`}>
          <ForumPostUserScreenInner />
        </DisabledFeatureScreen>
      </RouteParamsScreen>
    </PreRegistrationScreen>
  );
};

/**
 * The list of a user's posts. The list loads from the `userID` alone; the user's header, from the cache the caller
 * seeded, only supplies the title, which appears once it is available.
 */
const ForumPostUserScreenInner = () => {
  const params = useRouteParamsValue(ForumUserParamsSchema);
  const {data: user} = useUsersHeaderQuery(params.userID);
  return (
    <ForumPostScreenBase
      refreshOnUserNotification={true}
      queryParams={{creatorid: params.userID}}
      title={user ? `Posts by @${user.username}` : undefined}
    />
  );
};
