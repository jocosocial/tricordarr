import React from 'react';

import {BaseWarningView} from '#src/Components/Views/Warnings/BaseWarningView';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {CommonStackComponents, useCommonRoute} from '#src/Navigation/Stacks/Common/CommonStackComponents';

/**
 * Banner shown when the API client cannot reach the server. Tapping opens server URL settings.
 */
export const ConnectionDisruptedWarningView = () => {
  const openPath = useOpenPath();
  const commonRoute = useCommonRoute();

  const onPress = () => {
    openPath(AppPaths.configServerUrl());
  };

  return (
    <BaseWarningView
      variant={'error'}
      title={'Connection Disrupted'}
      message={'Tap here for more information'}
      onPress={onPress}
      disabled={commonRoute.name === CommonStackComponents.configServerUrlScreen}
    />
  );
};
