import type {PropsWithChildren} from 'react';

import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {useCommunitySupportAccess} from '#src/Hooks/CommunitySupport/useCommunitySupportAccess';
import {CommonStackComponents} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {NoAccessScreen} from '#src/Screens/Checkpoint/NoAccessScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';

/**
 * Logged-in, not pre-registration, feature-enabled wrapper for the Community Support screens, which
 * are limited to the Community Support team and TwitarrTeam and above.
 */
export const CommunitySupportFeatureScreen = ({children}: PropsWithChildren) => {
  return (
    <LoggedInScreen>
      <PreRegistrationScreen helpScreen={CommonStackComponents.communitySupportHelpScreen}>
        <DisabledFeatureScreen feature={SwiftarrFeature.communitySupport} urlPath={'/communitysupport'}>
          <CommunitySupportFeatureScreenInner>{children}</CommunitySupportFeatureScreenInner>
        </DisabledFeatureScreen>
      </PreRegistrationScreen>
    </LoggedInScreen>
  );
};

/**
 * Checkpoint to ensure the current user is on the Community Support team or is TwitarrTeam or above.
 */
const CommunitySupportFeatureScreenInner = ({children}: PropsWithChildren) => {
  const canAccessCommunitySupport = useCommunitySupportAccess();
  return (
    <NoAccessScreen hasAccess={canAccessCommunitySupport} testID={'not-community-support-back-button'}>
      {children}
    </NoAccessScreen>
  );
};
