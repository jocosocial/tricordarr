/** A slot on the Today screen. `announcements` can hold several cards; every other slot holds one. */
export type TodayCardSlot =
  | 'header'
  | 'timezoneWarning'
  | 'clockWarning'
  | 'announcements'
  | 'preRegistration'
  | 'welcomeAboard'
  | 'dailyTheme'
  | 'planner'
  | 'moderator'
  | 'twitarrTeam'
  | 'communitySupport'
  | 'appUpdate';

/** The order the cards stack in on a phone. */
export const TODAY_CARD_ORDER: readonly TodayCardSlot[] = [
  'header',
  'timezoneWarning',
  'clockWarning',
  'announcements',
  'preRegistration',
  'welcomeAboard',
  'dailyTheme',
  'planner',
  'moderator',
  'twitarrTeam',
  'communitySupport',
  'appUpdate',
];

/** The space in dp beside the rail that puts the planner in a column of its own, beside two columns of cards. */
export const TODAY_SIDE_PLANNER_MIN_WIDTH = 1000;
/** The width of that column. */
export const TODAY_SIDE_PLANNER_WIDTH = 360;

/** The day's information. */
const DAILY: readonly TodayCardSlot[] = ['header', 'announcements', 'dailyTheme'];
/** Warnings, and general cards that are not about the day. */
const GENERAL: readonly TodayCardSlot[] = [
  'timezoneWarning',
  'clockWarning',
  'preRegistration',
  'welcomeAboard',
  'moderator',
  'twitarrTeam',
  'communitySupport',
  'appUpdate',
];
/** Two columns where the planner has no column of its own. */
const BESIDE_PLANNER: readonly TodayCardSlot[] = [
  'header',
  'timezoneWarning',
  'clockWarning',
  'announcements',
  'preRegistration',
  'welcomeAboard',
  'dailyTheme',
];
const UNDER_PLANNER: readonly TodayCardSlot[] = [
  'planner',
  'moderator',
  'twitarrTeam',
  'communitySupport',
  'appUpdate',
];

export interface TodayColumnsInputs {
  /** The width the screen has beside the rail. */
  availableWidth: number;
  isTabletLayout: boolean;
  /** Which slots have a card showing (only truthiness matters). */
  shown: Record<TodayCardSlot, unknown>;
}

/**
 * The Today cards that are showing, by column. A phone has one column. A tablet has up to three: the day's information, warnings and general, and
 * the planner, or two where that is too narrow. A column never comes back empty, so it never takes room from the others; on
 * a day with nothing in the middle the theme moves over to fill that column.
 */
export const getTodayColumns = ({availableWidth, isTabletLayout, shown}: TodayColumnsInputs): TodayCardSlot[][] => {
  const pick = (slots: readonly TodayCardSlot[]) => slots.filter(slot => !!shown[slot]);
  const compact = (columns: TodayCardSlot[][]) => columns.filter(column => column.length > 0);
  if (!isTabletLayout) {
    return compact([pick(TODAY_CARD_ORDER)]);
  }
  if (shown.planner && availableWidth < TODAY_SIDE_PLANNER_MIN_WIDTH) {
    return compact([pick(BESIDE_PLANNER), pick(UNDER_PLANNER)]);
  }
  let daily = pick(DAILY);
  let general = pick(GENERAL);
  if (general.length === 0 && daily.length > 1 && shown.dailyTheme) {
    daily = daily.filter(slot => slot !== 'dailyTheme');
    general = ['dailyTheme'];
  }
  return compact([daily, general, pick(['planner'])]);
};
