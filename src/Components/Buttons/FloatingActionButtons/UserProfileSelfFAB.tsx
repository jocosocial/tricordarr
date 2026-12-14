import * as React from 'react';

import {BaseFAB} from '#src/Components/Buttons/FloatingActionButtons/BaseFAB';
import {AppIcons} from '#src/Enums/Icons';
import {CommonStackComponents, useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';

interface UserProfileSelfFABProps {
  showLabel?: boolean;
}

export const UserProfileSelfFAB = ({showLabel}: UserProfileSelfFABProps) => {
  const commonNavigation = useCommonStack();

  return (
    <BaseFAB
      icon={AppIcons.edituser}
      label={'Edit Profile'}
      showLabel={showLabel}
      onPress={() => commonNavigation.push(CommonStackComponents.editUserProfileScreen)}
      testID={'userProfileEdit-fab'}
    />
  );
};
