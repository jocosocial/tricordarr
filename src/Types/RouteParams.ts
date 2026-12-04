import type {PrivilegedUserAccounts} from '#src/Enums/UserAccessLevel';
import type {UserHeader} from '#src/Structs/ControllerStructs';

/**
 * Generic type for route params that support intent-based navigation.
 * Intent is a unique string (action_epochSeconds) that triggers one-time effects.
 */
export type WithIntent<TParams = Optional<{}>, TIntent = string> = TParams & {
  intent?: TIntent;
};

/**
 * Generic type for route params that support scroll-to-top intent.
 * A numeric timestamp that triggers a one-time scroll-to-top effect via useEffect.
 */
export type WithScrollToTopIntent<T = {}> = T & {
  scrollToTopIntent?: number;
};

/**
 * Route params specific to ScheduleDayScreen.
 */
export type ScheduleDayParams = WithIntent<{
  cruiseDay?: number;
  setPersonalFilter?: boolean;
  onlyNew?: boolean;
}>;

/**
 * Optional route params for screens that don't need the drawer.
 * This can be paired with getLeftBackHeaderButtons from the DrawerContext.
 */
export type NoDrawerParams = {
  noDrawer?: boolean;
};

/**
 * Generic type for route params that support per-screen elevation.
 * Carries the active privileged user identity to the destination screen.
 */
export type WithElevation<T = {}> = T & {
  asPrivilegedUser?: keyof typeof PrivilegedUserAccounts;
};

/**
 * Generic type for route params that seed initial participants on create screens.
 */
export type WithInitialUserHeaders<T = {}> = T & {
  initialUserHeaders?: UserHeader[];
};

/**
 * Generic type for optional route params.
 */
export type Optional<T> = T | undefined;

/**
 * Why the setup flow is running. All three share the server, conduct and account steps, which act
 * on an explicit server and change nothing about the active session until the account step commits.
 * Each then shows the session step, confirming the session the commit produced.
 * - firstRun: no session yet (or setup is being re-run). Continues to permissions and finish.
 * - boarding: leaving pre-registration for the ship. The commit deletes the pre-registration server,
 *   then it continues to permissions and finish like a first run.
 * - addAccount: adding another account or server beside the existing ones. Ends at the session step.
 */
export type OnboardingMode = 'firstRun' | 'boarding' | 'addAccount';
