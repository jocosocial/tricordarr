import {shouldSplitTodayColumns} from '#src/Libraries/Layout/TodayColumns';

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
