import {CommonActions, TabRouter} from '@react-navigation/routers';

import {withTodayHistoryFloor} from '#src/Libraries/Drawer/TabHistory';

const NAMES = ['Today', 'Forums', 'Seamail', 'Schedule', 'SettingsDestination'];
const router = TabRouter({backBehavior: 'history', initialRouteName: 'Today'});
const options = {routeNames: NAMES, routeParamList: {}, routeGetIdList: {}};

type State = ReturnType<typeof router.getInitialState>;

/** The router as BottomTabNavigator wraps it: every state it produces gets the Today floor. */
const floor = (state: State) => withTodayHistoryFloor(state, 'Today');
const navigate = (state: State, name: string) =>
  floor(router.getStateForAction(state, CommonActions.navigate(name), options) as State);
const back = (state: State) => {
  const next = router.getStateForAction(state, CommonActions.goBack(), options);
  return next ? floor(next as State) : null;
};
const focusedName = (state: State) => state.routes[state.index].name;
const historyNames = (state: State) =>
  state.history.map(item => state.routes.find(route => route.key === item.key)?.name);

/** What a link or notification that starts the app in `name` produces, as `getRehydratedState` builds it. */
const coldStart = (name: string) => floor(router.getRehydratedState({routes: [{name}]}, options) as State);

describe('withTodayHistoryFloor', () => {
  it('the router alone puts Today after the tab it came from (the bug)', () => {
    const state = navigate(router.getInitialState(options), 'Schedule');
    const afterToday = router.getStateForAction(state, CommonActions.navigate('Today'), options) as State;
    expect(historyNames(afterToday)).toEqual(['Schedule', 'Today']);
  });

  it('puts Today beneath a tab the app started in', () => {
    const state = coldStart('Schedule');
    expect(historyNames(state)).toEqual(['Today', 'Schedule']);
    expect(focusedName(back(state) as State)).toBe('Today');
  });

  it('pressing Today after a cold start leaves nothing to go back to', () => {
    const state = navigate(coldStart('Schedule'), 'Today');
    expect(historyNames(state)).toEqual(['Today']);
    expect(back(state)).toBeNull();
  });

  it('keeps tab-level history above Today: Forums -> Settings -> Back is Forums', () => {
    let state = floor(router.getInitialState(options));
    state = navigate(navigate(state, 'Forums'), 'SettingsDestination');
    expect(historyNames(state)).toEqual(['Today', 'Forums', 'SettingsDestination']);
    state = back(state) as State;
    expect(focusedName(state)).toBe('Forums');
    state = back(state) as State;
    expect(focusedName(state)).toBe('Today');
    expect(back(state)).toBeNull();
  });

  it('a warm link into another tab backs out to the tab before it, then Today', () => {
    let state = floor(router.getInitialState(options));
    state = navigate(navigate(state, 'Seamail'), 'Schedule');
    expect(focusedName((state = back(state) as State))).toBe('Seamail');
    expect(focusedName((state = back(state) as State))).toBe('Today');
    expect(back(state)).toBeNull();
  });

  it('Today -> Forums -> Today -> Back does not go to Forums', () => {
    let state = floor(router.getInitialState(options));
    state = navigate(navigate(state, 'Forums'), 'Today');
    expect(historyNames(state)).toEqual(['Today']);
    expect(back(state)).toBeNull();
  });

  it('returns the same object when the history is already right', () => {
    const state = coldStart('Schedule');
    expect(withTodayHistoryFloor(state, 'Today')).toBe(state);
  });

  it('leaves a partial state alone', () => {
    const partial = {stale: true, routes: [{name: 'Schedule'}]};
    expect(withTodayHistoryFloor(partial, 'Today')).toBe(partial);
  });
});
