import {useOobe} from '#src/Context/Contexts/OobeContext';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {useSecretTrigger} from '#src/Hooks/UI/useSecretTrigger';
import {AppConstants} from '#src/Libraries/AppConstants';
import {AppPaths} from '#src/Libraries/AppPaths';
import {createLogger} from '#src/Libraries/Logger';
import type {OpenPathOptions} from '#src/Libraries/OpenPath';

const logger = createLogger('useSkipSetupTrigger.ts');

/**
 * The secret escape hatch out of first-run setup, hung on the version text of the welcome step: tapped enough times,
 * it marks setup complete and goes to the app. Formerly a tap-the-header-title secret on OobeServerScreen.
 *
 * @param open Opens a path: `useOpenPath()` on a screen, the `openPath` library function outside one.
 */
export const useSkipSetupTrigger = (open: (path: string, options?: OpenPathOptions) => unknown) => {
  const {currentSession, switchToServer} = useSession();
  const {oobeFinish} = useOobe();

  return useSecretTrigger({
    onTrigger: () => {
      oobeFinish();
      // Skipping setup still needs a session to land in. Creating one remounts the navigators,
      // which then start in the app because setup is now complete.
      if (!currentSession) {
        switchToServer(AppConstants.serverUrl).catch(error => logger.error('Failed to create session:', error));
        return;
      }
      open(AppPaths.home(), {mode: 'replace'});
    },
  });
};
