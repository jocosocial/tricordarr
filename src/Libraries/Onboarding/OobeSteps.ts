import {shouldSplitView} from '#src/Libraries/Layout/ShellLayout';
import type {OobeStackComponents} from '#src/Navigation/Stacks/Oobe/OobeStackComponents';
import type {OnboardingMode} from '#src/Types/RouteParams';

/**
 * The steps of the setup flows, for the step list a tablet shows beside them. Pure, so the rules are unit testable.
 * See "Setup" in docs/architecture/interface/layout.md.
 */

export type OobeStepKey = 'welcome' | 'aboard' | 'location' | 'server' | 'account' | 'permissions' | 'finish';

export interface OobeStep {
  key: OobeStepKey;
  title: string;
  /** The setup stack's screens that belong to this step. A screen belongs to at most one step. */
  screens: readonly OobeStackComponents[];
}

/** Every step any flow has. */
export const OOBE_STEPS: Record<OobeStepKey, OobeStep> = {
  welcome: {key: 'welcome', title: 'Welcome', screens: ['OobeWelcomeScreen']},
  aboard: {key: 'aboard', title: 'Welcome Aboard', screens: ['OobePreregistrationScreen']},
  location: {key: 'location', title: 'Location', screens: ['OobeLocationScreen']},
  server: {key: 'server', title: 'Server', screens: ['OobeServerScreen']},
  // Logging in and creating an account are part of the account step: they commit, and setup resumes at the screen
  // that shows who is signed in, which ends the step.
  account: {
    key: 'account',
    title: 'Account',
    screens: ['OobeAccountScreen', 'LoginScreen', 'RegisterConductScreen', 'RegisterScreen', 'OobeSessionScreen'],
  },
  permissions: {key: 'permissions', title: 'Permissions', screens: ['OobePermissionsScreen']},
  finish: {key: 'finish', title: 'Finish', screens: ['OobeFinishScreen']},
};

/**
 * The steps of each flow, in the order the screens open them. On Land and On Ship are the same first-run flow; only
 * the server they start on differs. Boarding starts at "Welcome Aboard", and adding an account ends at the account.
 */
const FLOW_STEPS: Record<OnboardingMode, readonly OobeStepKey[]> = {
  firstRun: ['welcome', 'location', 'server', 'account', 'permissions', 'finish'],
  boarding: ['aboard', 'server', 'account', 'permissions', 'finish'],
  addAccount: ['server', 'account'],
};

const ONBOARDING_MODES: readonly string[] = Object.keys(FLOW_STEPS);

/** The steps of a flow, in order. */
export const getOobeFlowSteps = (mode: OnboardingMode): OobeStep[] => FLOW_STEPS[mode].map(key => OOBE_STEPS[key]);

/**
 * Whether a flow has steps left once its account step has committed. One that does comes back into setup after the
 * commit; one that does not is over, and the app opens.
 */
export const continuesAfterCommit = (mode: OnboardingMode): boolean => FLOW_STEPS[mode].at(-1) !== 'account';

/** The step a setup screen belongs to, or undefined for a screen that is not a step (a help page, say). */
export const getOobeStepKey = (screen: string): OobeStepKey | undefined =>
  (Object.values(OOBE_STEPS) as OobeStep[]).find(step => (step.screens as readonly string[]).includes(screen))?.key;

/** The part of a navigation route these rules read. */
export interface OobeRoute {
  name: string;
  params?: object;
}

const routeMode = (route: OobeRoute): OnboardingMode | undefined => {
  const mode = (route.params as {mode?: unknown} | undefined)?.mode;
  return typeof mode === 'string' && ONBOARDING_MODES.includes(mode) ? (mode as OnboardingMode) : undefined;
};

/**
 * Which flow the setup stack is running. Every step from the server on carries the mode in its params, and a resumed
 * flow starts at a screen that has it, so the nearest route that has one decides. Before the server step only the
 * first screen tells: "Welcome Aboard" starts boarding, anything else is first run.
 */
export const getOobeMode = (routes: readonly OobeRoute[], index: number): OnboardingMode => {
  for (let i = Math.min(index, routes.length - 1); i >= 0; i--) {
    const mode = routeMode(routes[i]);
    if (mode) {
      return mode;
    }
  }
  return routes.some(route => getOobeStepKey(route.name) === 'aboard') ? 'boarding' : 'firstRun';
};

export interface OobeProgress {
  mode: OnboardingMode;
  steps: OobeStep[];
  /** The index in `steps` of the step on screen, or -1 if none is. */
  currentIndex: number;
}

/**
 * Where the setup stack is in its flow. The current step is the focused screen's, or for a screen that is not a step
 * (a help page opened from one), the step it was opened from. The steps before it are done.
 */
export const getOobeProgress = (routes: readonly OobeRoute[], index: number): OobeProgress => {
  const mode = getOobeMode(routes, index);
  const steps = getOobeFlowSteps(mode);
  let currentIndex = -1;
  for (let i = Math.min(index, routes.length - 1); i >= 0 && currentIndex === -1; i--) {
    const key = getOobeStepKey(routes[i].name);
    if (key) {
      currentIndex = steps.findIndex(step => step.key === key);
    }
  }
  return {mode, steps, currentIndex};
};

export type OobeStepState = 'done' | 'current' | 'upcoming';

/** Whether a step of the flow is done, on screen, or still to come. */
export const getOobeStepState = (stepIndex: number, currentIndex: number): OobeStepState => {
  if (currentIndex === -1 || stepIndex > currentIndex) {
    return 'upcoming';
  }
  return stepIndex === currentIndex ? 'current' : 'done';
};

/**
 * How setup is framed:
 * - `none`: the phone layout, the screens alone.
 * - `band`: the artwork and steps in a band across the top, the step below. A tablet without room for two panes,
 *   such as an iPad in portrait.
 * - `sidebar`: the artwork and steps in a column on the left, the step beside it. Setup has no rail, so this is the
 *   same rule as a split view's, on the whole window.
 */
export type OobeFrame = 'none' | 'band' | 'sidebar';

/** The frame for the window setup is shown in. */
export const getOobeFrame = ({
  isTabletLayout,
  isTabletDevice,
  availableWidth,
}: {
  isTabletLayout: boolean;
  isTabletDevice: boolean;
  availableWidth: number;
}): OobeFrame => {
  if (!isTabletLayout) {
    return 'none';
  }
  return shouldSplitView({availableWidth, isTabletDevice}) ? 'sidebar' : 'band';
};
