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

/** Which cards are showing, by Today card (only truthiness matters). */
export interface TodayCardsShownFlags {
  dailyTheme: unknown;
  planner: unknown;
  moderator: unknown;
  twitarrTeam: unknown;
  communitySupport: unknown;
  appUpdate: unknown;
}

/**
 * Whether the Today screen's left (daily theme, planner) and right (moderator, Twitarr Team, Community Support, app
 * update) card columns have any card showing, so an empty column does not take half the row.
 */
export const getTodayColumnsShown = (shown: TodayCardsShownFlags): {left: boolean; right: boolean} => ({
  left: !!shown.dailyTheme || !!shown.planner,
  right: !!shown.moderator || !!shown.twitarrTeam || !!shown.communitySupport || !!shown.appUpdate,
});
