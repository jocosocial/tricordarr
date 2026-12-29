import {ROOMY_MIN_WIDTH} from '#src/Libraries/Layout/LayoutPresets';

/** A slot on the Today screen. `announcements` can hold several cards; every other slot holds one. */
export type TodayCardSlot =
  | 'header'
  | 'timezoneWarning'
  | 'clockWarning'
  | 'appUpdate'
  | 'announcements'
  | 'preRegistration'
  | 'welcomeAboard'
  | 'dailyTheme'
  | 'planner'
  | 'moderator'
  | 'twitarrTeam'
  | 'communitySupport';

/** The order the cards stack in on a phone. Alerts come first, under the header. */
export const TODAY_CARD_ORDER: readonly TodayCardSlot[] = [
  'header',
  'timezoneWarning',
  'clockWarning',
  'appUpdate',
  'announcements',
  'preRegistration',
  'welcomeAboard',
  'dailyTheme',
  'planner',
  'moderator',
  'twitarrTeam',
  'communitySupport',
];

/** The day's information. */
const DAILY: readonly TodayCardSlot[] = ['header', 'announcements', 'dailyTheme'];
/** Alerts first, then general cards that are not about the day. */
const GENERAL: readonly TodayCardSlot[] = [
  'timezoneWarning',
  'clockWarning',
  'appUpdate',
  'preRegistration',
  'welcomeAboard',
  'moderator',
  'twitarrTeam',
  'communitySupport',
];
/** Two columns where the planner has no column of its own. */
const BESIDE_PLANNER: readonly TodayCardSlot[] = [
  'header',
  'timezoneWarning',
  'clockWarning',
  'appUpdate',
  'announcements',
  'preRegistration',
  'welcomeAboard',
  'dailyTheme',
];
const UNDER_PLANNER: readonly TodayCardSlot[] = ['planner', 'moderator', 'twitarrTeam', 'communitySupport'];

export interface TodayColumnsInputs {
  /** The width the screen has, beside the rail. */
  availableWidth: number;
  isTabletLayout: boolean;
  /** Which slots have a card showing (only truthiness matters). */
  shown: Record<TodayCardSlot, unknown>;
}

/**
 * The Today cards that are showing, by column. A phone has one column. A tablet has up to three: the day's information,
 * alerts and general, and the planner, or two where that is too narrow. A column never comes back empty, so it never
 * takes room from the others. With room for three, dismissing a card never moves another one to a different group.
 */
export const getTodayColumns = ({availableWidth, isTabletLayout, shown}: TodayColumnsInputs): TodayCardSlot[][] => {
  const pick = (slots: readonly TodayCardSlot[]) => slots.filter(slot => !!shown[slot]);
  const compact = (columns: TodayCardSlot[][]) => columns.filter(column => column.length > 0);
  if (!isTabletLayout) {
    return compact([pick(TODAY_CARD_ORDER)]);
  }
  if (shown.planner && availableWidth < ROOMY_MIN_WIDTH) {
    return compact([pick(BESIDE_PLANNER), pick(UNDER_PLANNER)]);
  }
  return compact([pick(DAILY), pick(GENERAL), pick(['planner'])]);
};
