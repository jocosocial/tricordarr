/**
 * Pure rules for keeping a grid's place when its column count changes (the list remounts, so
 * the scroll offset is lost; the item index survives).
 */

/**
 * The smallest item index among the visible items, or undefined when none are known. Header and
 * footer tokens carry no index and are skipped.
 */
export const getFirstVisibleIndex = (indices: (number | null | undefined)[]): number | undefined => {
  let first: number | undefined;
  for (const index of indices) {
    if (typeof index === 'number' && (first === undefined || index < first)) {
      first = index;
    }
  }
  return first;
};

/**
 * The index to hand the remounted list as `initialScrollIndex`: the first item of the row that holds the
 * previously first visible item under the new column count. Undefined when the user was in the first row
 * (nothing to restore, and index 0 would scroll past a list header).
 */
export const getGridAnchorIndex = (firstVisibleIndex: number | undefined, numColumns: number): number | undefined => {
  if (firstVisibleIndex === undefined || firstVisibleIndex < 0) {
    return undefined;
  }
  const columns = Math.max(1, Math.floor(numColumns));
  const rowStart = Math.floor(firstVisibleIndex / columns) * columns;
  return rowStart > 0 ? rowStart : undefined;
};

/**
 * The item to keep in place while a grid is rearranged, by index: the one `isOpen` picks when it is on screen, and
 * otherwise the first on screen. Undefined when nothing is on screen.
 */
export const getGridPlaceIndex = (
  visibleIndices: readonly number[],
  isOpen: (index: number) => boolean,
): number | undefined => visibleIndices.find(isOpen) ?? getFirstVisibleIndex([...visibleIndices]);
