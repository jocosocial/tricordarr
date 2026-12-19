import type {PropsWithChildren} from 'react';

import {DiningDisclaimerView} from '#src/Components/Views/Static/DiningDisclaimerView';
import {useConfig} from '#src/Context/Contexts/ConfigContext';

/**
 * Checkpoint screen that holds back the dining menus until the person has accepted the disclaimer, once. Nothing
 * inside it mounts before then, so no menu request is made on a person's behalf.
 */
export const DiningDisclaimerScreen = ({children}: PropsWithChildren) => {
  const {appConfig, updateAppConfig} = useConfig();
  if (!appConfig.acknowledgedDiningDisclaimer) {
    return <DiningDisclaimerView onAcknowledge={() => updateAppConfig({acknowledgedDiningDisclaimer: true})} />;
  }
  return children;
};
