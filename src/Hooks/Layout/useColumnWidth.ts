import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAvailableWidth} from '#src/Hooks/Layout/useAvailableWidth';

export type ContentColumnWidth = 'reading' | 'wide' | 'full';

/**
 * Resolved pixel width of a content column: the window width capped by the column's max width.
 * For components that must compute (grid column counts, map sizing) rather than just style.
 */
export const useColumnWidth = (column: ContentColumnWidth = 'reading'): number => {
  const width = useAvailableWidth();
  const {layout} = useStyles();
  const max =
    column === 'reading' ? layout.contentMaxWidth : column === 'wide' ? layout.contentMaxWidthWide : undefined;
  return max === undefined ? width : Math.min(width, max);
};
