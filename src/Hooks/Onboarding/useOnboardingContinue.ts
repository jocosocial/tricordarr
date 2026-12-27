import {useCallback} from 'react';

import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {closeSetup} from '#src/Libraries/Navigation';
import {continuesAfterCommit} from '#src/Libraries/Onboarding/OobeSteps';
import type {OnboardingMode} from '#src/Types/RouteParams';

/**
 * Moves the setup flow on from its account step when the caller is still mounted: the commit changed no session,
 * or there was nothing to commit. It must end up where a commit that did remount the navigators would have: at the
 * screen that shows the session, or for a flow that ends at the account step, back in the app.
 *
 * `replace` is for a screen that should not be gone back to, such as a login form that just succeeded.
 */
export const useOnboardingContinue = (mode?: OnboardingMode) => {
  const openPath = useOpenPath();

  return useCallback(
    ({replace}: {replace?: boolean} = {}) => {
      if (!mode) {
        return;
      }
      if (continuesAfterCommit(mode)) {
        openPath(AppPaths.oobeSession({mode}), replace ? {mode: 'replace'} : undefined);
        return;
      }
      if (!closeSetup()) {
        openPath(AppPaths.home(), {mode: 'replace'});
      }
    },
    [mode, openPath],
  );
};
