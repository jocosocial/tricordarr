import React from 'react';

import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {useRouteParamsValue} from '#src/Hooks/UI/useRouteParams';
import {ForumPostSelfParamsSchema} from '#src/Navigation/RouteParams/ForumRouteParams';
import {CommonStackComponents} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';
import {ForumPostScreenBase} from '#src/Screens/Forum/Post/ForumPostScreenBase';

/**
 * The posts the user wrote.
 */
export const ForumPostSelfScreen = () => {
  const params = useRouteParamsValue(ForumPostSelfParamsSchema);
  return (
    <PreRegistrationScreen helpScreen={CommonStackComponents.forumThreadHelpScreen}>
      <DisabledFeatureScreen feature={SwiftarrFeature.forums} urlPath={'/forumpost/owned'}>
        <ForumPostScreenBase
          refreshOnUserNotification={true}
          queryParams={{byself: true}}
          scrollToTopIntent={params.scrollToTopIntent}
        />
      </DisabledFeatureScreen>
    </PreRegistrationScreen>
  );
};
