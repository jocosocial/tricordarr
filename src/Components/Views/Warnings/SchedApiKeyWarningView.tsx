import React from 'react';

import {BaseWarningView} from '#src/Components/Views/Warnings/BaseWarningView';
import {useSchedApiKey} from '#src/Hooks/Account/useSchedApiKey';
import {CommonStackComponents, useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';

/**
 * Banner shown while this device has no Sched API key stored: features that fetch the schedule from Sched
 * through this device need one. Tapping it opens Cruise Settings, where the key is entered. It stays hidden
 * until the stored key has been read, so it does not flash for a device that has one.
 */
export const SchedApiKeyWarningView = () => {
  const navigation = useCommonStack();
  const {schedApiKey, isLoading} = useSchedApiKey();

  return (
    <BaseWarningView
      title={'Missing Sched API Key'}
      message={'Certain schedule management actions are not available.'}
      visible={!isLoading && !schedApiKey}
      onPress={() => navigation.push(CommonStackComponents.cruiseSettingsScreen)}
    />
  );
};
