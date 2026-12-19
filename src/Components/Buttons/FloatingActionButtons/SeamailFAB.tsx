import * as React from 'react';

import {BaseFAB} from '#src/Components/Buttons/FloatingActionButtons/BaseFAB';
import {useElevation} from '#src/Context/Contexts/ElevationContext';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';

interface SeamailFABProps {
  showLabel?: boolean;
}

export const SeamailFAB = (props: SeamailFABProps) => {
  const openPath = useOpenPath();
  const {asPrivilegedUser} = useElevation();

  return (
    <BaseFAB
      onPress={() => openPath(AppPaths.seamailCreate({asPrivilegedUser}))}
      label={'New Seamail'}
      showLabel={props.showLabel}
      testID={'seamailCreate-fab'}
    />
  );
};
