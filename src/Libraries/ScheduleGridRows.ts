/**
 * The rows of the tablet schedule and LFG grid. Pure, so the rules can be tested without a list: how many cards fit
 * across, how items group by start time or by day, and which row an item landed in after the column count changed. The
 * day an item is under is `getScheduleListDay`'s, the same as in the single column list.
 */

/** Width in dp the start time column and the list's side padding take from the row. */
export const GRID_GUTTER_WIDTH = 120;
/** Width in dp a card needs, with the gap that follows it. */
export const GRID_CARD_PITCH = 270;
/** The gap between cards in dp, which the last card in a row does not need. */
export const GRID_CARD_GAP = 10;
/**
 * How many cards fit across a list `width` dp wide, never fewer than one.
 */
export const getGridColumnCount = (width: number): number =>
  Math.max(1, Math.floor((width - GRID_GUTTER_WIDTH + GRID_CARD_GAP) / GRID_CARD_PITCH));

/** An item with its position in the list it came from. */
export interface GridCell<T> {
  item: T;
  /** Position in the original list, which the list's scroll-to-now index counts in. */
  index: number;
}

/** One line of the grid: the cards that share a row, under the start time of their group. */
export interface GridRow<T> {
  /** Unique within the list, from the first card's key. */
  key: string;
  /** The group this row belongs to, which is what the start time label is for. */
  groupKey: string;
  /** The first row of its group, which carries the divider and the start time. */
  isGroupStart: boolean;
  cells: GridCell<T>[];
}

interface BuildGridRowsOptions<T> {
  /** Items with the same key sit under one start time. Compared only with the item just before, so an unsorted list never merges apart. */
  getGroupKey: (item: T) => string;
  getItemKey: (item: T) => string;
}

/**
 * Lay a list out in rows of `columns`, starting a new row whenever the group changes. A group is a run of neighbours with
 * the same key, so the order of the list is never changed.
 */
export const buildGridRows = <T>(
  items: T[],
  columns: number,
  {getGroupKey, getItemKey}: BuildGridRowsOptions<T>,
): GridRow<T>[] => {
  const perRow = Math.max(1, Math.floor(columns));
  const rows: GridRow<T>[] = [];
  let current: GridRow<T> | undefined;
  for (const [index, item] of items.entries()) {
    const cell = {item, index};
    const groupKey = getGroupKey(item);
    if (current && current.groupKey === groupKey && current.cells.length < perRow) {
      current.cells.push(cell);
      continue;
    }
    current = {
      key: `row-${getItemKey(item)}`,
      groupKey,
      isGroupStart: rows.length === 0 || rows[rows.length - 1].groupKey !== groupKey,
      cells: [cell],
    };
    rows.push(current);
  }
  return rows;
};

/**
 * The row that holds the item at `itemIndex` of the list, or the last row when the list has got shorter than that.
 * Undefined when there are no rows.
 */
export const findRowForItemIndex = <T>(rows: GridRow<T>[], itemIndex: number): number | undefined => {
  if (rows.length === 0) {
    return undefined;
  }
  const found = rows.findIndex(row => row.cells.some(cell => cell.index >= itemIndex));
  return found === -1 ? rows.length - 1 : found;
};

/**
 * The item to keep in place when the column count changes, as its position in the list: the one `isOpen` picks when that is
 * on screen, and otherwise the first on screen. Undefined when nothing is on screen.
 * @param visibleRows The rows on screen before the change, top to bottom.
 */
export const findGridAnchorItem = <T>(visibleRows: GridRow<T>[], isOpen: (item: T) => boolean): number | undefined =>
  (visibleRows.flatMap(row => row.cells).find(cell => isOpen(cell.item)) ?? visibleRows[0]?.cells[0])?.index;
