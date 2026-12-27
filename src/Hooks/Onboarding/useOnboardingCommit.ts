import {useCallback} from 'react';

import {useOobe} from '#src/Context/Contexts/OobeContext';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {useTwitarrWebview} from '#src/Hooks/UI/useTwitarrWebview';
import {createLogger} from '#src/Libraries/Logger';
import {startPushProvider} from '#src/Libraries/Notifications/Push';
import {continuesAfterCommit} from '#src/Libraries/Onboarding/OobeSteps';
import type {TokenStringData} from '#src/Structs/ControllerStructs';
import type {Account} from '#src/Structs/SessionStructs';
import type {OnboardingMode} from '#src/Types/RouteParams';

const logger = createLogger('useOnboardingCommit.ts');

/**
 * The one point where the setup flow changes the active session: a login, a new account, or
 * proceeding without one. Everything before it only looked at a server. What else the commit does
 * depends on why the flow is running (see OnboardingMode); with no mode it is a plain sign-in.
 *
 * The session change remounts the session scope, so the calling screen is normally gone by the
 * time these resolve. A flow with steps left comes back into setup at the screen that shows the
 * new session. One that ends here has no such screen, so the commit says what happened itself.
 */
export const useOnboardingCommit = (mode?: OnboardingMode) => {
  const {signIn, switchToServer, currentSession} = useSession();
  const {oobeCompleted, setResumeMode} = useOobe();
  const {clearCookies} = useTwitarrWebview();
  const {setSnackbarPayload} = useSnackbar();
  const resumes = mode !== undefined && continuesAfterCommit(mode);
  const announces = mode !== undefined && !resumes;

  /**
   * Work that has to happen before the dispatch, since nothing here survives it. Returns the
   * pre-registration session to retire when boarding.
   */
  const prepare = useCallback(async (): Promise<string | undefined> => {
    // Read on the far side of the remount, which would otherwise open the app.
    if (resumes && mode) {
      setResumeMode(mode);
    }
    if (mode !== 'boarding' || !currentSession) {
      return undefined;
    }
    // The store deletes the stored cookie with the account; this is the webview's own copy.
    try {
      await clearCookies(currentSession.serverUrl);
    } catch (error) {
      logger.warn('Failed to clear the pre-registration site cookie:', error);
    }
    return currentSession.sessionID;
  }, [mode, resumes, currentSession, setResumeMode, clearCookies]);

  /**
   * Commit by signing in with a token already obtained from `serverUrl`.
   */
  const commitSignIn = useCallback(
    async (serverUrl: string, token: TokenStringData, siteCookie?: string | null): Promise<Account> => {
      const boardFromSessionID = await prepare();
      const account = await signIn(serverUrl, token, {siteCookie, boardFromSessionID});
      // Signing in to the account that is already active changes no session, so nothing remounts
      // and there is nothing to resume. The caller is still mounted and moves on itself.
      if (currentSession?.accountID === account.accountID && currentSession.serverUrl === account.serverUrl) {
        setResumeMode(null);
      }
      if (announces) {
        setSnackbarPayload({message: `Signed in as ${account.username || account.userID}`, messageType: 'success'});
      }
      // During first-run setup the finish step starts push, after the permissions step.
      if (oobeCompleted) {
        await startPushProvider();
      }
      return account;
    },
    [prepare, signIn, oobeCompleted, currentSession, setResumeMode, announces, setSnackbarPayload],
  );

  /**
   * Commit without an account, to the anonymous session for `serverUrl`.
   *
   * Boarding this way deletes the pre-registration account with no account to hand its
   * notification settings to, so they are discarded. An account signed in later starts from the
   * fixed defaults. Device-wide settings are unaffected.
   */
  const commitAnonymous = useCallback(
    async (serverUrl: string): Promise<void> => {
      const boardFromSessionID = await prepare();
      await switchToServer(serverUrl, {boardFromSessionID});
      if (announces) {
        setSnackbarPayload({message: `Using ${serverUrl} without an account`, messageType: 'info'});
      }
    },
    [prepare, switchToServer, announces, setSnackbarPayload],
  );

  return {commitSignIn, commitAnonymous};
};
