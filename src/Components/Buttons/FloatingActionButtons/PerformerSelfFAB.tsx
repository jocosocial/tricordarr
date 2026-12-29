import React from 'react';

import {BaseFAB} from '#src/Components/Buttons/FloatingActionButtons/BaseFAB';
import {AppIcons} from '#src/Enums/Icons';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';

/** Opens the user's own performer profile, or the form to create it. Only for users who have one or may create one. */
export const PerformerSelfFAB = () => {
  const openPath = useOpenPath();
  return (
    <BaseFAB
      icon={AppIcons.performer}
      label={'Performer Profile'}
      onPress={() => openPath(AppPaths.performerSelf())}
      testID={'performerSelf-fab'}
    />
  );
};
