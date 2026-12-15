import React from 'react';

import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {useScrollToTopSignal} from '#src/Hooks/List/useScrollToTopSignal';
import {AppPaths} from '#src/Libraries/AppPaths';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';
import {ForumPostScreenBase} from '#src/Screens/Forum/Post/ForumPostScreenBase';

/**
 * The posts the user wrote.
 */
export const ForumPostSelfScreen = () => {
  const scrollToTopIntent = useScrollToTopSignal();
  return (
    <PreRegistrationScreen helpPath={AppPaths.forumThreadHelp()}>
      <DisabledFeatureScreen feature={SwiftarrFeature.forums} urlPath={'/forumpost/owned'}>
        <ForumPostScreenBase
          refreshOnUserNotification={true}
          queryParams={{byself: true}}
          scrollToTopIntent={scrollToTopIntent}
        />
      </DisabledFeatureScreen>
    </PreRegistrationScreen>
  );
};
