import {useCallback, useMemo, useState} from 'react';

import {getFirstVisibleIndex, getGridAnchorIndex} from '#src/Libraries/List/GridScrollAnchor';
import {getRestoredItemIndex, rememberItemIndex} from '#src/Libraries/ScrollRestoration';

interface ViewableItem {
  index?: number | null;
}

/** Stable, so FlashList does not re-register the viewability tracker every render. */
const viewabilityConfig = {itemVisiblePercentThreshold: 1};

/**
 * Keeps a grid's place when its column count changes. A FlashList cannot change `numColumns` in place, so
 * the grid remounts (`key`) and would restart at the top. This hook tracks the first visible item and hands
 * the new instance its row as `initialScrollIndex`. Pass `listKey` (the `key`), `initialScrollIndex`,
 * `onViewableItemsChanged` and `viewabilityConfig` to `AppFlashList`.
 *
 * With `restoreKey` the place also survives the whole screen being mounted again, which a tablet crossing between one
 * pane and two does.
 */
export const useGridScrollAnchor = (numColumns: number, restoreKey?: string) => {
  // A mutable holder instead of state: scrolling must not re-render the grid, but the key change must read it.
  const [tracker] = useState<{firstVisibleIndex: number | undefined; visible: number[]}>(() => ({
    firstVisibleIndex: restoreKey ? getRestoredItemIndex(restoreKey) : undefined,
    visible: [],
  }));

  const onViewableItemsChanged = useCallback(
    ({viewableItems}: {viewableItems: ViewableItem[]}) => {
      tracker.visible = viewableItems.map(item => item.index).filter(index => typeof index === 'number');
      tracker.firstVisibleIndex = getFirstVisibleIndex(tracker.visible);
      if (restoreKey && tracker.firstVisibleIndex !== undefined) {
        rememberItemIndex(restoreKey, tracker.firstVisibleIndex);
      }
    },
    [restoreKey, tracker],
  );

  /** The indices of the items on screen, in no particular order. */
  const getVisibleIndices = useCallback((): readonly number[] => tracker.visible, [tracker]);

  // Recomputed only when the column count changes, which is also when the list remounts. The tracker holds the
  // last index the outgoing list reported, so it is read at the moment the key changes and not after.
  const {listKey, initialScrollIndex} = useMemo(
    () => ({
      listKey: `grid-${numColumns}`,
      initialScrollIndex: getGridAnchorIndex(tracker.firstVisibleIndex, numColumns),
    }),
    [numColumns, tracker],
  );

  return {listKey, initialScrollIndex, onViewableItemsChanged, viewabilityConfig, getVisibleIndices};
};
