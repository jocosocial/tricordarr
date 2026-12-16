import type {StackScreenProps} from '@react-navigation/stack';
import React from 'react';

import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {useRouteParamsValue} from '#src/Hooks/UI/useRouteParams';
import {AppPaths} from '#src/Libraries/AppPaths';
import {ForumPostHashtagParamsSchema} from '#src/Navigation/RouteParams/ForumRouteParams';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';
import {RouteParamsScreen} from '#src/Screens/Checkpoint/RouteParamsScreen';
import {ForumPostScreenBase} from '#src/Screens/Forum/Post/ForumPostScreenBase';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.forumPostHashtagScreen>;

/**
 * The posts that carry one hashtag. Wraps the list in the route-params gate.
 */
export const ForumPostHashtagScreen = (props: Props) => {
  return (
    <PreRegistrationScreen helpPath={AppPaths.forumThreadHelp()}>
      <RouteParamsScreen
        schema={ForumPostHashtagParamsSchema}
        urlPath={`/forumpost/search?hashtag=${props.route.params.hashtag}`}>
        <DisabledFeatureScreen
          feature={SwiftarrFeature.forums}
          urlPath={`/forumpost/search?hashtag=${props.route.params.hashtag}`}>
          <ForumPostHashtagScreenInner />
        </DisabledFeatureScreen>
      </RouteParamsScreen>
    </PreRegistrationScreen>
  );
};

/**
 * The list of posts for the hashtag in the route params.
 */
const ForumPostHashtagScreenInner = () => {
  const params = useRouteParamsValue(ForumPostHashtagParamsSchema);
  return (
    <ForumPostScreenBase
      refreshOnUserNotification={false}
      queryParams={{hashtag: params.hashtag}}
      title={params.hashtag}
    />
  );
};
