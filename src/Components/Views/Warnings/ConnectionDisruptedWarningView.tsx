import pluralize from 'pluralize';
import React from 'react';

import {BaseWarningView} from '#src/Components/Views/Warnings/BaseWarningView';
import {useOutboxCounts, usePendingContentEnabled} from '#src/Hooks/Outbox/useOutbox';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {CommonStackComponents, useCommonRoute} from '#src/Navigation/Stacks/Common/CommonStackComponents';

/**
 * Banner shown when the API client cannot reach the server. Tapping opens server URL settings. While the outbox holds
 * content that will send by itself, the message says how much.
 */
export const ConnectionDisruptedWarningView = () => {
  const openPath = useOpenPath();
  const commonRoute = useCommonRoute();
  const {queued} = useOutboxCounts();
  const automatic = usePendingContentEnabled();
  const message =
    queued > 0 && automatic
      ? `${pluralize('item', queued, true)} will send when the server is back. Tap here for more information`
      : 'Tap here for more information';

  const onPress = () => {
    openPath(AppPaths.configServerUrl());
  };

  return (
    <BaseWarningView
      variant={'error'}
      title={'Connection Disrupted'}
      message={message}
      onPress={onPress}
      disabled={commonRoute.name === CommonStackComponents.configServerUrlScreen}
    />
  );
};
