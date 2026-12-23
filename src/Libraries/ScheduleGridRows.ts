/**
 * The rows of the tablet schedule and LFG grid. Pure, so the rules can be tested without a list: which items fold into
 * the all-day strip, how many cards fit across, how items group by start time, and which row an item landed in after the
 * column count changed.
 */

/** Width in dp the start time column and the list's side padding take from the row. */
export const GRID_GUTTER_WIDTH = 120;
/** Width in dp a card needs, with the gap that follows it. */
export const GRID_CARD_PITCH = 270;
/** The gap between cards in dp, which the last card in a row does not need. */
export const GRID_CARD_GAP = 10;
/** An item longer than this many hours folds into the strip above the grid. */
export const LONG_ITEM_HOURS = 4;

const MS_PER_HOUR = 60 * 60 * 1000;

/**
 * How many cards fit across a list `width` dp wide, never fewer than one.
 */
export const getGridColumnCount = (width: number): number =>
  Math.max(1, Math.floor((width - GRID_GUTTER_WIDTH + GRID_CARD_GAP) / GRID_CARD_PITCH));

interface TimedItem {
  startTime?: string;
  endTime?: string;
}

/**
 * Whether an item runs for more than `hours`, measured as elapsed time between two instants, so a clock change inside
 * it counts as the time that really passed. An item without both times is never long.
 */
export const isLongItem = (item: TimedItem, hours: number = LONG_ITEM_HOURS): boolean => {
  if (!item.startTime || !item.endTime) {
    return false;
  }
  const start = Date.parse(item.startTime);
  const end = Date.parse(item.endTime);
  return Number.isFinite(start) && Number.isFinite(end) && end - start > hours * MS_PER_HOUR;
};

/** An item with its position in the list it came from. */
export interface GridCell<T> {
  item: T;
  /** Position in the original list, which the list's scroll-to-now index counts in. */
  index: number;
}

/** A list's items split into the ones the grid lays out and the ones that fold into the strip. */
export interface PartitionedItems<T> {
  regular: GridCell<T>[];
  long: GridCell<T>[];
}

/**
 * Split a list into the items the grid lays out and the long ones for the strip, keeping each one's original position.
 * @param fold When false nothing is folded, such as a list that spans every day.
 */
export const partitionLongItems = <T extends TimedItem>(items: T[], fold: boolean): PartitionedItems<T> => {
  const regular: GridCell<T>[] = [];
  const long: GridCell<T>[] = [];
  items.forEach((item, index) => {
    (fold && isLongItem(item) ? long : regular).push({item, index});
  });
  return {regular, long};
};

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
 * Lay cells out in rows of `columns`, starting a new row whenever the group changes. A group is a run of neighbours with
 * the same key, so the order of the list is never changed.
 */
export const buildGridRows = <T>(
  cells: GridCell<T>[],
  columns: number,
  {getGroupKey, getItemKey}: BuildGridRowsOptions<T>,
): GridRow<T>[] => {
  const perRow = Math.max(1, Math.floor(columns));
  const rows: GridRow<T>[] = [];
  let current: GridRow<T> | undefined;
  for (const cell of cells) {
    const groupKey = getGroupKey(cell.item);
    if (current && current.groupKey === groupKey && current.cells.length < perRow) {
      current.cells.push(cell);
      continue;
    }
    current = {
      key: `row-${getItemKey(cell.item)}`,
      groupKey,
      isGroupStart: rows.length === 0 || rows[rows.length - 1].groupKey !== groupKey,
      cells: [cell],
    };
    rows.push(current);
  }
  return rows;
};

/**
 * The row to scroll to for the item at `itemIndex` of the original list. An item folded into the strip has no row, so
 * it is the first row after it, or the last row when it was the last. Undefined when there are no rows.
 */
export const findRowForItemIndex = <T>(rows: GridRow<T>[], itemIndex: number): number | undefined => {
  if (rows.length === 0) {
    return undefined;
  }
  const found = rows.findIndex(row => row.cells.some(cell => cell.index >= itemIndex));
  return found === -1 ? rows.length - 1 : found;
};
