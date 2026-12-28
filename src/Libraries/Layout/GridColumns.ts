/** Space (dp) between grid cells and between the grid and the edge of its container. */
export const GRID_GAP = 16;

/**
 * How many columns of at least `minItemWidth` fit in `width` when there is a gap before, between and after the
 * columns. Never fewer than `minColumns`, so a narrow container still gets a grid.
 */
export const getGridColumnCount = ({
  width,
  minItemWidth,
  gap = GRID_GAP,
  minColumns = 1,
}: {
  width: number;
  minItemWidth: number;
  gap?: number;
  minColumns?: number;
}): number => Math.max(minColumns, Math.floor((width - gap) / (minItemWidth + gap)));

/**
 * A grid whose cells keep the width they have when it is `fullWidth` wide and holds `fullColumns`, however much
 * narrower it is: how many of those columns fit in `width`, and the padding at each side that centers them.
 * `edgePadding` is the list's own side padding at the full width.
 */
export const getFixedGridLayout = ({
  width,
  fullWidth,
  fullColumns,
  edgePadding,
}: {
  width: number;
  fullWidth: number;
  fullColumns: number;
  edgePadding: number;
}): {columns: number; sidePadding: number} => {
  const cellWidth = (fullWidth - 2 * edgePadding) / fullColumns;
  // The tolerance keeps the last column when the division lands a hair under a whole number.
  const columns = Math.max(1, Math.floor((width - 2 * edgePadding) / cellWidth + 0.001));
  return {columns, sidePadding: Math.max(0, (width - columns * cellWidth) / 2)};
};
