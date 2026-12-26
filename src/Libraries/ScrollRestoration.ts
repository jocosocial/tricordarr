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

/**
 * The same for a grid, by the first item on screen. An offset would show other items once the number of columns changes,
 * which crossing between one pane and two does.
 */
const itemIndices = new Map<string, number>();

/** The first item the grid of `key` last had on screen, if it was seen. */
export const getRestoredItemIndex = (key: string): number | undefined => itemIndices.get(key);

/** Remembers the first item the grid of `key` has on screen. */
export const rememberItemIndex = (key: string, index: number): void => {
  itemIndices.set(key, index);
};
