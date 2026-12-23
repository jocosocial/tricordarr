/**
 * Where each list was scrolled to, by the key of the route it is on, so a list that is mounted again keeps its place. A
 * tab's screens are remounted when a tablet crosses between one pane and two (one stack view becomes two), and nothing
 * else about the screen has changed, so the list must come back where the user left it. Kept in memory: an offset is
 * worth nothing after the app restarts.
 */
const offsets = new Map<string, number>();

/** The offset the list of the route `routeKey` was last scrolled to, if it was. */
export const getRestoredScrollOffset = (routeKey: string): number | undefined => offsets.get(routeKey);

/** Remembers the offset the list of the route `routeKey` is scrolled to. */
export const rememberScrollOffset = (routeKey: string, offset: number): void => {
  offsets.set(routeKey, offset);
};
