/**
 * The standard widths and proportions for tablet layouts. A screen picks one of these by name. Tune a preset here rather
 * than giving a screen numbers of its own, so that similar screens keep looking alike.
 */

/** The narrowest page that puts two columns side by side. The detail beside a list on an 11 inch iPad has to fit this. */
export const TWO_COLUMN_MIN_WIDTH = 700;
/** The least space beside the rail that is drawn as two panes. */
export const TWO_PANE_MIN_WIDTH = 840;
/** The narrowest page with room for more than two columns' worth of content. */
export const ROOMY_MIN_WIDTH = 1000;
/**
 * The narrowest cell of a grid of text cards, such as the daily themes: four across an iPad in landscape, two in
 * portrait. Narrower than this, a card's text wraps too often to read.
 */
export const CARD_GRID_MIN_ITEM_WIDTH = 240;

/**
 * The narrow pane of a split view:
 * - `list`: rows that open something in the wide pane beside it.
 * - `side`: a whole screen, opened from the wide pane beside it.
 */
export type PanePreset = 'list' | 'side';

/** A pane's share of the space beside the rail, and the limits it is kept within. They are phone widths. */
const PANES: Record<PanePreset, {min: number; max: number; share: number}> = {
  list: {min: 340, max: 400, share: 0.35},
  side: {min: 375, max: 430, share: 0.35},
};

/** The width of a split view's narrow pane. The other pane gets the rest. */
export const getPaneWidth = (preset: PanePreset, availableWidth: number): number => {
  const {min, max, share} = PANES[preset];
  return Math.min(max, Math.max(min, Math.round(availableWidth * share)));
};

/**
 * Columns within one page:
 * - `sidebar`: what the page is about on the left, and its details in a wider column on the right.
 * - `equal`: columns of the same kind of thing, such as cards.
 */
export type ColumnsPreset = 'sidebar' | 'equal';

/** Each column's share of the row, relative to the others. The last one repeats for any further columns. */
const COLUMN_WEIGHTS: Record<ColumnsPreset, readonly number[]> = {
  sidebar: [2, 3],
  equal: [1],
};

/** A column's share of the row, relative to the other columns. */
export const getColumnWeight = (preset: ColumnsPreset, index: number): number => {
  const weights = COLUMN_WEIGHTS[preset];
  return weights[Math.min(index, weights.length - 1)];
};

/** Whether a page has room to put things side by side. */
export type PageSpace = 'single' | 'columns';

/**
 * What fits in a page's own measured width, which is 0 before it lays out. Always `single` on a phone, whatever its
 * width.
 */
export const getPageSpace = ({
  isTabletLayout,
  containerWidth,
}: {
  isTabletLayout: boolean;
  containerWidth: number;
}): PageSpace => {
  return isTabletLayout && containerWidth >= TWO_COLUMN_MIN_WIDTH ? 'columns' : 'single';
};
