import * as React from 'react';

import {BaseFAB} from '#src/Components/Buttons/FloatingActionButtons/BaseFAB';
import {AppIcons} from '#src/Enums/Icons';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';

interface UserProfileSelfFABProps {
  showLabel?: boolean;
}

export const UserProfileSelfFAB = ({showLabel}: UserProfileSelfFABProps) => {
  const openPath = useOpenPath();

  return (
    <BaseFAB
      icon={AppIcons.edituser}
      label={'Edit Profile'}
      showLabel={showLabel}
      onPress={() => openPath(AppPaths.editUserProfile())}
      testID={'userProfileEdit-fab'}
    />
  );
};
