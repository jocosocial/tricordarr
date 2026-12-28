import {useCallback, useEffect, useMemo, useState} from 'react';

import {applyHeldOrder, getRememberedHeldOrder, rememberHeldOrder} from '#src/Libraries/List/HeldOrder';

interface UseHeldOrderProps<TItem> {
  /** The list in the cache's order. */
  data: readonly TItem[];
  /** Must be the same function on every render, or the rows are rebuilt on every render. */
  getKey?: (item: TItem, index: number) => string;
  /** False for a list that always shows the cache's order. */
  enabled: boolean;
  /** True while a refresh the user asked for is running. The list shows the cache's order until it ends. */
  following: boolean;
  /** The sort and filter the list shows. When it changes the list takes the cache's order. */
  orderKey?: string;
  /** Set to bring back the order held under this key when the list is mounted again. */
  rememberKey?: string;
}

interface UseHeldOrderReturn<TItem> {
  /** The rows to show. */
  rows: readonly TItem[];
  /** Take the cache's order now, and hold that. */
  releaseOrder: () => void;
}

/** Whether `keys` is the order already held. */
const isHeld = (held: readonly string[] | undefined, keys: readonly string[]) =>
  held !== undefined && held.length === keys.length && held.every((key, position) => key === keys[position]);

/**
 * Holds a mounted list in the order it was shown in. The rows still come from `data`, so what they say stays current,
 * but a row the cache has moved stays where the user saw it until `releaseOrder`, a refresh or a new `orderKey`.
 * Nothing here scrolls the list.
 */
export const useHeldOrder = <TItem>({
  data,
  getKey,
  enabled,
  following,
  orderKey,
  rememberKey,
}: UseHeldOrderProps<TItem>): UseHeldOrderReturn<TItem> => {
  const holding = enabled && getKey !== undefined;
  const [held, setHeld] = useState<readonly string[] | undefined>(() =>
    rememberKey ? getRememberedHeldOrder(rememberKey, orderKey) : undefined,
  );
  const [heldOrderKey, setHeldOrderKey] = useState(orderKey);
  const orderChanged = heldOrderKey !== orderKey;

  const rows = useMemo(
    () => (!holding || following || orderChanged || !held ? data : applyHeldOrder(held, data, getKey)),
    [data, following, getKey, held, holding, orderChanged],
  );
  const keys = useMemo(() => (holding ? rows.map(getKey) : undefined), [getKey, holding, rows]);

  // What is shown becomes what is held. Set while rendering, so the list never draws an order it is not holding.
  if (orderChanged) {
    setHeldOrderKey(orderKey);
  }
  if (keys && !isHeld(held, keys)) {
    setHeld(keys);
  }

  useEffect(() => {
    if (rememberKey && keys) {
      rememberHeldOrder(rememberKey, orderKey, keys);
    }
  }, [keys, orderKey, rememberKey]);

  const releaseOrder = useCallback(() => setHeld(undefined), []);

  return {rows, releaseOrder};
};
