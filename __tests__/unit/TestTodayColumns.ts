import {getTodayColumnsShown, shouldSplitTodayColumns} from '#src/Libraries/Layout/TodayColumns';

describe('shouldSplitTodayColumns', () => {
  it('splits only on expanded with a card in both columns', () => {
    expect(shouldSplitTodayColumns({isExpanded: true, showLeft: true, showRight: true})).toBe(true);
  });

  it('stacks full width when the right column is empty (a normal user)', () => {
    expect(shouldSplitTodayColumns({isExpanded: true, showLeft: true, showRight: false})).toBe(false);
  });

  it('stacks full width when the left column is empty', () => {
    expect(shouldSplitTodayColumns({isExpanded: true, showLeft: false, showRight: true})).toBe(false);
  });

  it('stacks when expanded has no cards at all', () => {
    expect(shouldSplitTodayColumns({isExpanded: true, showLeft: false, showRight: false})).toBe(false);
  });

  it('never splits below expanded', () => {
    expect(shouldSplitTodayColumns({isExpanded: false, showLeft: true, showRight: true})).toBe(false);
  });
});

describe('getTodayColumnsShown', () => {
  const none = {
    dailyTheme: undefined,
    planner: undefined,
    moderator: undefined,
    twitarrTeam: undefined,
    communitySupport: undefined,
    appUpdate: undefined,
  };

  it('reports both columns empty when no card shows', () => {
    expect(getTodayColumnsShown(none)).toEqual({left: false, right: false});
  });

  it('puts the daily theme and planner on the left', () => {
    expect(getTodayColumnsShown({...none, planner: {}})).toEqual({left: true, right: false});
    expect(getTodayColumnsShown({...none, dailyTheme: {}})).toEqual({left: true, right: false});
  });

  it('puts the privileged summaries and app update on the right', () => {
    expect(getTodayColumnsShown({...none, moderator: {}})).toEqual({left: false, right: true});
    expect(getTodayColumnsShown({...none, appUpdate: {}})).toEqual({left: false, right: true});
  });
});
