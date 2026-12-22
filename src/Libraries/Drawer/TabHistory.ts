/** One entry of a tab navigator's `history`: a visited route, or other bookkeeping the router keeps there. */
type TabHistoryItem = {type: string; key?: string};

/** The parts of a tab navigator state that `withTodayHistoryFloor` reads and rewrites. */
type TabHistoryState = {
  stale?: boolean;
  index?: number;
  routes: {key?: string; name: string}[];
  history?: unknown[];
};

/**
 * Rewrites a tab navigator state's `history` (the `'history'` back behavior) so that Today is always its first entry,
 * and is its only entry while Today is focused. That is Back rules 2 and 3 (see `TAB_BACK_BEHAVIOR`): from a non-Today
 * tab root Back retraces the tabs visited since Today, most recent first (Forums -> Settings -> Back is Forums), and
 * always ends at Today, and arriving at Today clears that trail, so Back from Today never goes "forward" to another
 * tab. Without it, pressing Today after another tab (a notification opened an event, say) put Today after that tab, so
 * Back from Today returned to it. Returns `state` itself when the history is already right.
 *
 * @param state A tab navigator state, as the router produced it.
 * @param homeRouteName The name of the Today tab's route.
 */
export const withTodayHistoryFloor = <State extends object>(state: State, homeRouteName: string): State => {
  const {stale, index, routes, history: stateHistory} = state as State & TabHistoryState;
  // A partial state (stale) has no keys or history yet; the router completes it before it is used.
  if (stale || index === undefined || !stateHistory) {
    return state;
  }
  const home = routes.find(route => route.name === homeRouteName);
  const focused = routes[index];
  if (!home?.key || !focused?.key) {
    return state;
  }
  const items = stateHistory as TabHistoryItem[];
  const others = items.filter(item => item.type !== 'route');
  const visited = items.filter(item => item.type === 'route' && item.key !== home.key && item.key !== focused.key);
  const routeItems: TabHistoryItem[] =
    focused.key === home.key
      ? [{type: 'route', key: home.key}]
      : [{type: 'route', key: home.key}, ...visited, {type: 'route', key: focused.key}];
  const history = [...others, ...routeItems];
  const unchanged =
    history.length === items.length &&
    history.every((item, i) => item.type === items[i].type && item.key === items[i].key);
  return unchanged ? state : {...state, history};
};
