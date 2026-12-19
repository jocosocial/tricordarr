import React from 'react';

import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {AppPaths} from '#src/Libraries/AppPaths';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';
import {ForumPostScreenBase} from '#src/Screens/Forum/Post/ForumPostScreenBase';

export const ForumPostFavoriteScreen = () => {
  return (
    <PreRegistrationScreen helpPath={AppPaths.forumThreadHelp()}>
      <DisabledFeatureScreen feature={SwiftarrFeature.forums} urlPath={'/forumpost/favorite'}>
        <ForumPostScreenBase refreshOnUserNotification={true} queryParams={{bookmarked: true}} />
      </DisabledFeatureScreen>
    </PreRegistrationScreen>
  );
};
