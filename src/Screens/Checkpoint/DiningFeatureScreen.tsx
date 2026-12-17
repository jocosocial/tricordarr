import type {PropsWithChildren} from 'react';

import {DiningDisclaimerScreen} from '#src/Screens/Checkpoint/DiningDisclaimerScreen';
import {ExperimentsScreen} from '#src/Screens/Checkpoint/ExperimentsScreen';

/**
 * Experiments-only, disclaimer-accepted wrapper used by the dining menus screens. The menus come from Holland America,
 * not Swiftarr, so there is no login, pre-registration or maintenance checkpoint.
 */
export const DiningFeatureScreen = ({children}: PropsWithChildren) => {
  return (
    <ExperimentsScreen>
      <DiningDisclaimerScreen>{children}</DiningDisclaimerScreen>
    </ExperimentsScreen>
  );
};
