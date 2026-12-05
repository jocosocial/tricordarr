import {compareVersions} from 'compare-versions';
import React from 'react';
import DeviceInfo from 'react-native-device-info';

import {AppUpdateCard} from '#src/Components/Cards/MainScreen/AppUpdateCard';
import {useClientConfig} from '#src/Hooks/Server/useClientConfig';

/**
 * The Today screen's app update notice. Renders nothing unless the server reports a newer app version than this one.
 */
export const TodayAppUpdateCard = () => {
  const {data} = useClientConfig();
  const currentVersion = DeviceInfo.getVersion();
  const latestVersion = data?.spec.latestVersion;

  if (!latestVersion) {
    return null;
  }

  try {
    if (compareVersions(currentVersion, latestVersion) < 0) {
      return <AppUpdateCard latestVersion={latestVersion} currentVersion={currentVersion} />;
    }
  } catch {
    return null;
  }

  return null;
};
