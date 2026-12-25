import {
  getColumnWeight,
  getPageSpace,
  getPaneWidth,
  ROOMY_MIN_WIDTH,
  TWO_COLUMN_MIN_WIDTH,
} from '#src/Libraries/Layout/LayoutPresets';

describe('getPaneWidth', () => {
  it.each([
    [840, 340, 375],
    [1154, 346, 404],
    [1320, 390, 430],
    [2200, 390, 430],
  ])('gives %s of space a list pane of %s and a side pane of %s', (availableWidth, list, side) => {
    expect(getPaneWidth('list', availableWidth)).toBe(list);
    expect(getPaneWidth('side', availableWidth)).toBe(side);
  });
});

describe('getColumnWeight', () => {
  it('gives the sidebar two fifths of the row', () => {
    const [side, main] = [0, 1].map(index => getColumnWeight('sidebar', index));
    expect(side / (side + main)).toBe(0.4);
  });

  it('gives every equal column the same share, however many there are', () => {
    expect([0, 1, 2].map(index => getColumnWeight('equal', index))).toEqual([1, 1, 1]);
  });
});

describe('getPageSpace', () => {
  const onTablet = (containerWidth: number) => getPageSpace({isTabletLayout: true, containerWidth});

  it('goes from one column to two to roomy as the page widens', () => {
    expect(onTablet(TWO_COLUMN_MIN_WIDTH - 1)).toBe('single');
    expect(onTablet(TWO_COLUMN_MIN_WIDTH)).toBe('columns');
    expect(onTablet(ROOMY_MIN_WIDTH - 1)).toBe('columns');
    expect(onTablet(ROOMY_MIN_WIDTH)).toBe('roomy');
  });

  it('fits two columns beside a list on an 11 inch iPad', () => {
    const besideRail = 1194 - 80;
    expect(onTablet(besideRail - getPaneWidth('list', besideRail))).toBe('columns');
  });

  it('is single before the page is measured, and always on a phone layout', () => {
    expect(onTablet(0)).toBe('single');
    expect(getPageSpace({isTabletLayout: false, containerWidth: 2000})).toBe('single');
  });
});
