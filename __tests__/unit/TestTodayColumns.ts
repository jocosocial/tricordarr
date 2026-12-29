import {ROOMY_MIN_WIDTH} from '#src/Libraries/Layout/LayoutPresets';
import {getTodayColumns, TODAY_CARD_ORDER, type TodayCardSlot} from '#src/Libraries/Layout/TodayColumns';

const show = (...slots: TodayCardSlot[]) =>
  Object.fromEntries(TODAY_CARD_ORDER.map(slot => [slot, slots.includes(slot)])) as Record<TodayCardSlot, boolean>;
const everything = show(...TODAY_CARD_ORDER);
const WIDE = 1154;
const NARROW = 778;

describe('getTodayColumns', () => {
  it('stacks every card in one column on a phone, whatever its width', () => {
    expect(getTodayColumns({availableWidth: 390, isTabletLayout: false, shown: everything})).toEqual([
      [...TODAY_CARD_ORDER],
    ]);
    expect(getTodayColumns({availableWidth: 1200, isTabletLayout: false, shown: everything})).toHaveLength(1);
  });

  it.each([
    ['wide', WIDE, 3],
    ['narrow', NARROW, 2],
  ])('puts every showing card in exactly one column on a %s tablet', (_, availableWidth, count) => {
    const columns = getTodayColumns({availableWidth, isTabletLayout: true, shown: everything});
    expect(columns).toHaveLength(count);
    expect(columns.flat().sort()).toEqual([...TODAY_CARD_ORDER].sort());
  });

  it('gives the planner its own last column from the side planner width', () => {
    const at = (availableWidth: number) => getTodayColumns({availableWidth, isTabletLayout: true, shown: everything});
    expect(at(ROOMY_MIN_WIDTH)[2]).toEqual(['planner']);
    expect(at(ROOMY_MIN_WIDTH - 1)[1][0]).toBe('planner');
  });

  it('groups the day, then alerts and general, then the planner', () => {
    expect(getTodayColumns({availableWidth: WIDE, isTabletLayout: true, shown: everything})).toEqual([
      ['header', 'announcements', 'dailyTheme'],
      [
        'timezoneWarning',
        'clockWarning',
        'appUpdate',
        'preRegistration',
        'welcomeAboard',
        'moderator',
        'twitarrTeam',
        'communitySupport',
      ],
      ['planner'],
    ]);
  });

  it('leads with the alerts, under the header, when the planner takes the second column', () => {
    const [first] = getTodayColumns({availableWidth: NARROW, isTabletLayout: true, shown: everything});
    expect(first.slice(0, 5)).toEqual(['header', 'timezoneWarning', 'clockWarning', 'appUpdate', 'announcements']);
  });

  it('drops to two columns when the last alert or general card goes, without moving a card', () => {
    const shown = show('header', 'announcements', 'dailyTheme', 'planner');
    expect(getTodayColumns({availableWidth: WIDE, isTabletLayout: true, shown})).toEqual([
      ['header', 'announcements', 'dailyTheme'],
      ['planner'],
    ]);
  });

  it('never returns an empty column', () => {
    expect(getTodayColumns({availableWidth: WIDE, isTabletLayout: true, shown: show()})).toEqual([]);
    expect(getTodayColumns({availableWidth: WIDE, isTabletLayout: true, shown: show('dailyTheme')})).toEqual([
      ['dailyTheme'],
    ]);
    expect(getTodayColumns({availableWidth: NARROW, isTabletLayout: true, shown: show('planner')})).toEqual([
      ['planner'],
    ]);
  });

  it('splits the day and general cards in portrait without a planner (signed out)', () => {
    const shown = show('header', 'welcomeAboard', 'dailyTheme');
    expect(getTodayColumns({availableWidth: NARROW, isTabletLayout: true, shown})).toEqual([
      ['header', 'dailyTheme'],
      ['welcomeAboard'],
    ]);
  });
});
