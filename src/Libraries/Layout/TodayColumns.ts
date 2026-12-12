export interface TodayColumnsInputs {
  isExpanded: boolean;
  showLeft: boolean;
  showRight: boolean;
}

/**
 * Whether the Today cards go in two side by side columns: only on an expanded width and only when both columns have a
 * card showing. Otherwise they stack in a single full width column, so an empty column never takes half the row.
 */
export const shouldSplitTodayColumns = ({isExpanded, showLeft, showRight}: TodayColumnsInputs): boolean =>
  isExpanded && showLeft && showRight;
