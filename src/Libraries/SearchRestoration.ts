/**
 * What was typed in each search, by the key of the route it is on, so a search that is mounted again keeps its results.
 * A tablet crossing between one pane and two remounts a tab's screens (see `ScrollRestoration`). Kept in memory only.
 */
const queries = new Map<string, string>();

/** What was last typed in the search of the route `routeKey`, if anything was. */
export const getRestoredSearch = (routeKey: string): string | undefined => queries.get(routeKey);

/** Remembers what is typed in the search of the route `routeKey`. */
export const rememberSearch = (routeKey: string, query: string): void => {
  queries.set(routeKey, query);
};
