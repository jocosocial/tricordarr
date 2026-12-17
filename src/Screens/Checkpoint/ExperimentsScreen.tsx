import type {PropsWithChildren} from 'react';

import {ExperimentsView} from '#src/Components/Views/Static/ExperimentsView';
import {useConfig} from '#src/Context/Contexts/ConfigContext';

/**
 * Checkpoint screen for features that are only available while experiments are enabled.
 */
export const ExperimentsScreen = ({children}: PropsWithChildren) => {
  const {appConfig} = useConfig();
  if (!appConfig.enableExperiments) {
    return <ExperimentsView />;
  }
  return children;
};
