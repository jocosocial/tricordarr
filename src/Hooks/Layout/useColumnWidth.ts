import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAvailableWidth} from '#src/Hooks/Layout/useAvailableWidth';

/**
 * The widths a screen can pick for its content: `reading` for text and forms, `wide` for card lists, `document` for
 * long standalone text such as the FAQ, and `full` to opt out.
 */
export type ContentColumnWidth = 'reading' | 'wide' | 'document' | 'full';

/**
 * Resolved pixel width of a content column: the window width capped by the column's max width.
 * For components that must compute (grid column counts, map sizing) rather than just style.
 */
export const useColumnWidth = (column: ContentColumnWidth = 'reading'): number => {
  const width = useAvailableWidth();
  const {layout} = useStyles();
  const max = {
    reading: layout.contentMaxWidth,
    wide: layout.contentMaxWidthWide,
    document: layout.contentMaxWidthDocument,
    full: undefined,
  }[column];
  return max === undefined ? width : Math.min(width, max);
};
