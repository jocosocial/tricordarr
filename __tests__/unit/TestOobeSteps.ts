import {
  continuesAfterCommit,
  getOobeFlowSteps,
  getOobeFrame,
  getOobeMode,
  getOobeProgress,
  getOobeStepKey,
  getOobeStepState,
  OOBE_STEPS,
  type OobeRoute,
} from '#src/Libraries/Onboarding/OobeSteps';

const titlesOf = (routes: OobeRoute[]) => getOobeProgress(routes, routes.length - 1).steps.map(step => step.title);
const currentOf = (routes: OobeRoute[]) => {
  const {steps, currentIndex} = getOobeProgress(routes, routes.length - 1);
  return steps[currentIndex]?.key;
};

describe('getOobeFlowSteps', () => {
  it('runs first run from the welcome screen to finish', () => {
    expect(getOobeFlowSteps('firstRun').map(step => step.key)).toEqual([
      'welcome',
      'location',
      'server',
      'account',
      'permissions',
      'finish',
    ]);
  });

  it('starts boarding at Welcome Aboard and skips the location', () => {
    expect(getOobeFlowSteps('boarding').map(step => step.key)).toEqual([
      'aboard',
      'server',
      'account',
      'permissions',
      'finish',
    ]);
  });

  it('ends adding an account at the account', () => {
    expect(getOobeFlowSteps('addAccount').map(step => step.key)).toEqual(['server', 'account']);
  });

  it('gives every screen at most one step', () => {
    const screens = Object.values(OOBE_STEPS).flatMap(step => step.screens);
    expect(new Set(screens).size).toBe(screens.length);
  });
});

describe('continuesAfterCommit', () => {
  it('comes back into setup when permissions and finish are still to come', () => {
    expect(continuesAfterCommit('firstRun')).toBe(true);
    expect(continuesAfterCommit('boarding')).toBe(true);
  });

  it('is over once an added account has committed', () => {
    expect(continuesAfterCommit('addAccount')).toBe(false);
  });
});

describe('getOobeStepKey', () => {
  it('puts logging in and registering in the account step', () => {
    expect(getOobeStepKey('LoginScreen')).toBe('account');
    expect(getOobeStepKey('RegisterConductScreen')).toBe('account');
    expect(getOobeStepKey('RegisterScreen')).toBe('account');
  });

  it('keeps the account step current while the new session is shown', () => {
    expect(getOobeStepKey('OobeSessionScreen')).toBe('account');
  });

  it('has no step for a help page', () => {
    expect(getOobeStepKey('NetworkHelpScreen')).toBeUndefined();
  });
});

describe('getOobeMode', () => {
  it('is first run before the server step, on land or on ship', () => {
    expect(getOobeMode([{name: 'OobeWelcomeScreen'}, {name: 'OobeLocationScreen'}], 1)).toBe('firstRun');
  });

  it('is boarding from Welcome Aboard, before any step carries the mode', () => {
    expect(getOobeMode([{name: 'OobePreregistrationScreen'}], 0)).toBe('boarding');
  });

  it('takes the nearest mode a route carries', () => {
    const routes = [
      {name: 'OobeServerScreen', params: {mode: 'addAccount'}},
      {name: 'OobeAccountScreen', params: {mode: 'addAccount', serverUrl: 'https://example.com'}},
    ];
    expect(getOobeMode(routes, 1)).toBe('addAccount');
  });

  it('keeps the mode of a resumed flow on the steps after it', () => {
    const routes = [
      {name: 'OobeSessionScreen', params: {mode: 'boarding'}},
      {name: 'OobePermissionsScreen'},
      {name: 'OobeFinishScreen'},
    ];
    expect(getOobeMode(routes, 2)).toBe('boarding');
  });

  it('ignores a mode param that is not a flow', () => {
    expect(getOobeMode([{name: 'OobeWelcomeScreen'}, {name: 'SomeHelpScreen', params: {mode: 'dark'}}], 1)).toBe(
      'firstRun',
    );
  });
});

describe('getOobeProgress', () => {
  it('lists the first-run steps on land too, with the current one from the focused screen', () => {
    const routes: OobeRoute[] = [
      {name: 'OobeWelcomeScreen'},
      {name: 'OobeLocationScreen'},
      {name: 'OobeServerScreen', params: {mode: 'firstRun', location: 'land', serverUrl: 'https://start.twitarr.com'}},
    ];
    expect(titlesOf(routes)).toEqual(['Welcome', 'Location', 'Server', 'Account', 'Permissions', 'Finish']);
    expect(currentOf(routes)).toBe('server');
  });

  it('stays on the account step while logging in', () => {
    const routes: OobeRoute[] = [
      {name: 'OobeServerScreen', params: {mode: 'boarding'}},
      {name: 'OobeAccountScreen', params: {mode: 'boarding'}},
      {name: 'LoginScreen', params: {mode: 'boarding'}},
    ];
    expect(currentOf(routes)).toBe('account');
  });

  it('keeps the step a help page was opened from', () => {
    const routes: OobeRoute[] = [{name: 'OobeServerScreen', params: {mode: 'firstRun'}}, {name: 'NetworkHelpScreen'}];
    expect(currentOf(routes)).toBe('server');
  });

  it('shows a resumed flow as still on the account step', () => {
    expect(currentOf([{name: 'OobeSessionScreen', params: {mode: 'boarding'}}])).toBe('account');
  });

  it('counts the steps before a resumed flow as done', () => {
    const progress = getOobeProgress(
      [{name: 'OobeSessionScreen', params: {mode: 'firstRun'}}, {name: 'OobePermissionsScreen'}],
      1,
    );
    expect(progress.currentIndex).toBe(4);
    expect(getOobeStepState(3, progress.currentIndex)).toBe('done');
  });

  it('reads the focused route, not routes above it', () => {
    const routes: OobeRoute[] = [{name: 'OobeWelcomeScreen'}, {name: 'OobeLocationScreen'}];
    expect(getOobeProgress(routes, 0).currentIndex).toBe(0);
  });

  it('has no current step when no screen is one', () => {
    expect(getOobeProgress([{name: 'NetworkHelpScreen'}], 0).currentIndex).toBe(-1);
  });
});

describe('getOobeStepState', () => {
  it('marks the steps before the current one done and the rest upcoming', () => {
    expect([0, 1, 2, 3].map(index => getOobeStepState(index, 2))).toEqual(['done', 'done', 'current', 'upcoming']);
  });

  it('marks nothing done when there is no current step', () => {
    expect(getOobeStepState(0, -1)).toBe('upcoming');
  });
});

describe('getOobeFrame', () => {
  it('leaves a phone layout alone', () => {
    expect(getOobeFrame({isTabletLayout: false, isTabletDevice: false, availableWidth: 900})).toBe('none');
    expect(getOobeFrame({isTabletLayout: false, isTabletDevice: true, availableWidth: 700})).toBe('none');
  });

  it('puts the steps beside the screens on an iPad in landscape', () => {
    expect(getOobeFrame({isTabletLayout: true, isTabletDevice: true, availableWidth: 1210})).toBe('sidebar');
  });

  it('puts the steps above the screens on an iPad in portrait', () => {
    expect(getOobeFrame({isTabletLayout: true, isTabletDevice: true, availableWidth: 834})).toBe('band');
  });
});
