import React from 'react';

import {BaseFAB} from '#src/Components/Buttons/FloatingActionButtons/BaseFAB';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';

interface PhotostreamFABProps {
  showLabel?: boolean;
}

export const PhotostreamFAB = (props: PhotostreamFABProps) => {
  const openPath = useOpenPath();
  return (
    <BaseFAB
      onPress={() => openPath(AppPaths.photostreamImageCreate())}
      label={'New Post'}
      showLabel={props.showLabel}
      testID={'photostreamCreate-fab'}
    />
  );
};
