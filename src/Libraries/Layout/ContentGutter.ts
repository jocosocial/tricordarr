/** How far a touch may travel (pt) and still count as a tap rather than the start of a scroll or swipe. */
export const GUTTER_TAP_SLOP = 10;

export interface GutterInputs {
  /** Width of the area the column is centered in. */
  containerWidth: number;
  /** The column's width cap, or undefined when it has none (phones, `contentWidth='full'`). */
  columnMaxWidth: number | undefined;
}

/**
 * Width of the empty strip to the left of a centered, width-capped content column. Zero when the column has no cap
 * or fills the container.
 */
export const getLeftGutterWidth = ({containerWidth, columnMaxWidth}: GutterInputs): number => {
  if (columnMaxWidth === undefined || containerWidth <= columnMaxWidth) {
    return 0;
  }
  return (containerWidth - columnMaxWidth) / 2;
};

/**
 * Whether a tap at `x` (measured from the container's left edge) landed in the left gutter. The column's own edge
 * is not part of the gutter.
 */
export const isLeftGutterTap = ({x, containerWidth, columnMaxWidth}: GutterInputs & {x: number}): boolean => {
  const gutter = getLeftGutterWidth({containerWidth, columnMaxWidth});
  return gutter > 0 && x >= 0 && x < gutter;
};

/** Whether a touch that moved `dx`, `dy` from where it started is still a tap. */
export const isTapMovement = ({dx, dy}: {dx: number; dy: number}): boolean =>
  Math.abs(dx) <= GUTTER_TAP_SLOP && Math.abs(dy) <= GUTTER_TAP_SLOP;
