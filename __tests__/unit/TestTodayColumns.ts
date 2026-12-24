import {
  getTodayColumns,
  TODAY_CARD_ORDER,
  TODAY_SIDE_PLANNER_MIN_WIDTH,
  type TodayCardSlot,
} from '#src/Libraries/Layout/TodayColumns';

const show = (...slots: TodayCardSlot[]) =>
  Object.fromEntries(TODAY_CARD_ORDER.map(slot => [slot, slots.includes(slot)])) as Record<TodayCardSlot, boolean>;
const everything = show(...TODAY_CARD_ORDER);
const WIDE = 1154;
const NARROW = 778;

describe('getTodayColumns', () => {
  it('stacks every card in one column on a phone, whatever its width', () => {
    expect(getTodayColumns({widthBesideClosedRail: 390, isTabletLayout: false, shown: everything})).toEqual([
      [...TODAY_CARD_ORDER],
    ]);
    expect(getTodayColumns({widthBesideClosedRail: 1200, isTabletLayout: false, shown: everything})).toHaveLength(1);
  });

  it.each([
    ['wide', WIDE, 3],
    ['narrow', NARROW, 2],
  ])('puts every showing card in exactly one column on a %s tablet', (_, widthBesideClosedRail, count) => {
    const columns = getTodayColumns({widthBesideClosedRail, isTabletLayout: true, shown: everything});
    expect(columns).toHaveLength(count);
    expect(columns.flat().sort()).toEqual([...TODAY_CARD_ORDER].sort());
  });

  it('gives the planner its own last column from the side planner width', () => {
    const at = (widthBesideClosedRail: number) =>
      getTodayColumns({widthBesideClosedRail, isTabletLayout: true, shown: everything});
    expect(at(TODAY_SIDE_PLANNER_MIN_WIDTH)[2]).toEqual(['planner']);
    expect(at(TODAY_SIDE_PLANNER_MIN_WIDTH - 1)[1][0]).toBe('planner');
  });

  it('groups the day, then warnings and general, then the planner', () => {
    expect(getTodayColumns({widthBesideClosedRail: WIDE, isTabletLayout: true, shown: everything})).toEqual([
      ['header', 'announcements', 'dailyTheme'],
      [
        'timezoneWarning',
        'clockWarning',
        'preRegistration',
        'welcomeAboard',
        'moderator',
        'twitarrTeam',
        'communitySupport',
        'appUpdate',
      ],
      ['planner'],
    ]);
  });

  it('drops to two columns when the last warning or general card goes, without moving a card', () => {
    const shown = show('header', 'announcements', 'dailyTheme', 'planner');
    expect(getTodayColumns({widthBesideClosedRail: WIDE, isTabletLayout: true, shown})).toEqual([
      ['header', 'announcements', 'dailyTheme'],
      ['planner'],
    ]);
  });

  it('never returns an empty column', () => {
    expect(getTodayColumns({widthBesideClosedRail: WIDE, isTabletLayout: true, shown: show()})).toEqual([]);
    expect(getTodayColumns({widthBesideClosedRail: WIDE, isTabletLayout: true, shown: show('dailyTheme')})).toEqual([
      ['dailyTheme'],
    ]);
    expect(getTodayColumns({widthBesideClosedRail: NARROW, isTabletLayout: true, shown: show('planner')})).toEqual([
      ['planner'],
    ]);
  });

  it('splits the day and general cards in portrait without a planner (signed out)', () => {
    const shown = show('header', 'welcomeAboard', 'dailyTheme');
    expect(getTodayColumns({widthBesideClosedRail: NARROW, isTabletLayout: true, shown})).toEqual([
      ['header', 'dailyTheme'],
      ['welcomeAboard'],
    ]);
  });
});
