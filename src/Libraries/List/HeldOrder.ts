/**
 * The order a mounted list holds. A list keeps its rows in the order it first showed them while the cache moves them to
 * where the server would sort them, so nothing the user is reading moves. See the Lists page of the handbook.
 */

/**
 * The positions in `values` of one longest run that only rises. Rows on such a run are in the same order in the list
 * as in the cache, so they are the ones a new row can be placed against.
 */
const longestRisingRun = (values: readonly number[]): Set<number> => {
  // tails[n] is the position in `values` that ends the best run of length n + 1 found so far.
  const tails: number[] = [];
  const previous: number[] = new Array(values.length).fill(-1);
  values.forEach((value, position) => {
    let low = 0;
    let high = tails.length;
    while (low < high) {
      const middle = Math.floor((low + high) / 2);
      if (values[tails[middle]] < value) {
        low = middle + 1;
      } else {
        high = middle;
      }
    }
    previous[position] = low > 0 ? tails[low - 1] : -1;
    tails[low] = position;
  });
  const run = new Set<number>();
  let position = tails.length > 0 ? tails[tails.length - 1] : -1;
  while (position !== -1) {
    run.add(position);
    position = previous[position];
  }
  return run;
};

/**
 * `data` in the order the list is holding. `heldKeys` are the keys of the rows as the list last showed them, and
 * `data` is the same list in the cache's order.
 *
 * - A row the list already shows keeps its place, wherever the cache has moved it.
 * - A row that has gone from `data` goes.
 * - A row the list has not shown goes before the row that follows it in the cache, skipping rows the list is holding
 *   out of place. With no such row after it, as for a newly loaded page, it goes at the end.
 *
 * Returns `data` itself when that is already the order.
 */
export const applyHeldOrder = <TItem>(
  heldKeys: readonly string[],
  data: readonly TItem[],
  getKey: (item: TItem, index: number) => string,
): readonly TItem[] => {
  const dataKeys = data.map(getKey);
  const cachePosition = new Map<string, number>();
  dataKeys.forEach((key, position) => cachePosition.set(key, position));

  const kept = heldKeys.filter(key => cachePosition.has(key));
  if (kept.length === data.length) {
    return kept.every((key, position) => key === dataKeys[position])
      ? data
      : kept.map(key => data[cachePosition.get(key)!]);
  }

  const run = longestRisingRun(kept.map(key => cachePosition.get(key)!));
  const inPlace = new Set(kept.filter((_, position) => run.has(position)));
  const shown = new Set(kept);

  // Walked from the end, so each unseen row knows the in-place row that follows it.
  const arrivalsBefore = new Map<string, TItem[]>();
  const arrivalsAtEnd: TItem[] = [];
  let following: string | undefined;
  for (let position = dataKeys.length - 1; position >= 0; position--) {
    const key = dataKeys[position];
    if (inPlace.has(key)) {
      following = key;
    } else if (!shown.has(key)) {
      const arrivals = following === undefined ? arrivalsAtEnd : (arrivalsBefore.get(following) ?? []);
      arrivals.unshift(data[position]);
      if (following !== undefined) {
        arrivalsBefore.set(following, arrivals);
      }
    }
  }

  return [
    ...kept.flatMap(key => [...(arrivalsBefore.get(key) ?? []), data[cachePosition.get(key)!]]),
    ...arrivalsAtEnd,
  ];
};

/**
 * The held order of each list that is to come back as it was, by the key of the route it is on. A tab's screens are
 * remounted when a tablet crosses between one pane and two, and the list must come back in the order it was left in,
 * as it comes back at the same offset. Kept in memory, and only good for the sort and filter it was held under.
 */
const heldOrders = new Map<string, {orderKey: string | undefined; keys: readonly string[]}>();

/** The order the list of the route `routeKey` was last holding under `orderKey`, if it was. */
export const getRememberedHeldOrder = (
  routeKey: string,
  orderKey: string | undefined,
): readonly string[] | undefined => {
  const remembered = heldOrders.get(routeKey);
  return remembered && remembered.orderKey === orderKey ? remembered.keys : undefined;
};

/**
 * Whether the list of the route `routeKey` was last holding an order under another sort or filter than `orderKey`. A
 * list mounted again under a new sort is a new list, which starts at its top.
 */
export const wasHeldUnderAnotherOrder = (routeKey: string, orderKey: string | undefined): boolean => {
  const remembered = heldOrders.get(routeKey);
  return remembered !== undefined && remembered.orderKey !== orderKey;
};

/** Remembers the order the list of the route `routeKey` is holding under `orderKey`. */
export const rememberHeldOrder = (routeKey: string, orderKey: string | undefined, keys: readonly string[]): void => {
  heldOrders.set(routeKey, {orderKey, keys});
};
