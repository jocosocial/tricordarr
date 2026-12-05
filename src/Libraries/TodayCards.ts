import type {TodayCardKey} from '#src/Libraries/AppConfig';

/**
 * What the app needs to know about a hideable Today card, in the order the cards appear on the screen.
 */
export interface TodayCardInfo {
  key: TodayCardKey;
  /** Name used in dismiss alerts and on the Today Settings switch. */
  title: string;
  /** Helper text under the Today Settings switch. */
  description: string;
  /** Whether the card can be hidden for the rest of the day as well as for good. */
  snoozable: boolean;
}

export const TODAY_CARDS: TodayCardInfo[] = [
  {key: 'header', title: 'Header', description: 'The date and picture at the top.', snoozable: false},
  {
    key: 'preRegistration',
    title: 'Pre-Registration Setup',
    description: 'Suggested things to do before the cruise, shown while pre-registration is on.',
    snoozable: false,
  },
  {key: 'dailyTheme', title: 'Daily Theme', description: "Today's theme.", snoozable: true},
  {key: 'dayPlanner', title: 'Planner', description: 'The next few hours of your day.', snoozable: false},
  {
    key: 'moderator',
    title: 'Moderator Summary',
    description: 'Open reports and new interactions. Moderators only.',
    snoozable: false,
  },
  {
    key: 'twitarrTeam',
    title: 'Twitarr Team Summary',
    description: 'New @TwitarrTeam seamails and forum mentions. Twitarr Team only.',
    snoozable: false,
  },
  {
    key: 'communitySupport',
    title: 'Community Support Summary',
    description: 'Open reports and new interactions. Community Support only.',
    snoozable: false,
  },
];

/**
 * Looks up a Today card's info by key.
 */
export const getTodayCardInfo = (key: TodayCardKey): TodayCardInfo => {
  const info = TODAY_CARDS.find(c => c.key === key);
  if (!info) {
    throw new Error(`Unknown Today card: ${key}`);
  }
  return info;
};
