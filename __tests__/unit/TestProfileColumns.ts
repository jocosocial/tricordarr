import {PROFILE_TWO_COLUMN_MIN_WIDTH, shouldSplitProfileColumns} from '#src/Libraries/Layout/ProfileColumns';

describe('shouldSplitProfileColumns', () => {
  it('splits on a tablet layout once the container is wide enough', () => {
    expect(shouldSplitProfileColumns({isTabletLayout: true, containerWidth: PROFILE_TWO_COLUMN_MIN_WIDTH})).toBe(true);
  });

  it('stacks on a tablet layout when the container is too narrow', () => {
    expect(shouldSplitProfileColumns({isTabletLayout: true, containerWidth: PROFILE_TWO_COLUMN_MIN_WIDTH - 1})).toBe(
      false,
    );
  });

  it('stacks before the container has been measured', () => {
    expect(shouldSplitProfileColumns({isTabletLayout: true, containerWidth: 0})).toBe(false);
  });

  it('always stacks on a phone layout', () => {
    expect(shouldSplitProfileColumns({isTabletLayout: false, containerWidth: 2000})).toBe(false);
  });
});
