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
