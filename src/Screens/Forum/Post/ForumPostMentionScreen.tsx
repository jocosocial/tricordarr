import React, {useEffect, useRef, useState} from 'react';

import {InboxAccountGroup} from '#src/Components/Lists/InboxAccountGroup';
import {useElevation} from '#src/Context/Contexts/ElevationContext';
import {ElevationProvider} from '#src/Context/Providers/ElevationProvider';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {useRouteParamsValue} from '#src/Hooks/UI/useRouteParams';
import {AppPaths} from '#src/Libraries/AppPaths';
import {ForumPostMentionParamsSchema} from '#src/Navigation/RouteParams/ForumRouteParams';
import {useUserNotificationDataQuery} from '#src/Queries/Alert/NotificationQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';
import {ForumPostScreenBase} from '#src/Screens/Forum/Post/ForumPostScreenBase';

/**
 * The posts that mention the user, or the privileged account chosen in the route params.
 */
export const ForumPostMentionScreen = () => {
  const params = useRouteParamsValue(ForumPostMentionParamsSchema);
  return (
    <LoggedInScreen>
      <PreRegistrationScreen helpPath={AppPaths.forumPostMentionHelp()}>
        <DisabledFeatureScreen feature={SwiftarrFeature.forums} urlPath={'/forumpost/mentions'}>
          <ElevationProvider key={params.asPrivilegedUser ?? 'self'} initialElevation={params.asPrivilegedUser}>
            <ForumPostMentionScreenInner />
          </ElevationProvider>
        </DisabledFeatureScreen>
      </PreRegistrationScreen>
    </LoggedInScreen>
  );
};

/**
 * Mention list with optional Moderator / TwitarrTeam inbox switching.
 */
const ForumPostMentionScreenInner = () => {
  const {asPrivilegedUser} = useElevation();
  const {data: userNotificationData} = useUserNotificationDataQuery();
  const [userSwitchScrollToTopIntent, setUserSwitchScrollToTopIntent] = useState<number | undefined>(undefined);
  const prevAsPrivilegedUserRef = useRef(asPrivilegedUser);

  useEffect(() => {
    if (prevAsPrivilegedUserRef.current !== asPrivilegedUser) {
      prevAsPrivilegedUserRef.current = asPrivilegedUser;
      setUserSwitchScrollToTopIntent(Date.now());
    }
  }, [asPrivilegedUser]);

  const queryParams = asPrivilegedUser ? {mentionname: asPrivilegedUser} : {mentionself: true};

  const header = (
    <InboxAccountGroup
      testID={'forumMentionAccount-button'}
      unreadCounts={{
        self: userNotificationData?.newForumMentionCount,
        moderator: userNotificationData?.moderatorData?.newModeratorForumMentionCount,
        TwitarrTeam: userNotificationData?.moderatorData?.newTTForumMentionCount,
      }}
    />
  );

  return (
    <ForumPostScreenBase
      refreshOnUserNotification={true}
      queryParams={queryParams}
      header={header}
      scrollToTopIntent={userSwitchScrollToTopIntent}
      helpPath={AppPaths.forumPostMentionHelp()}
    />
  );
};
