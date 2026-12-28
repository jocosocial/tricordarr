import {getGridColumnCount} from '#src/Libraries/Layout/GridColumns';
import {
  CARD_GRID_MIN_ITEM_WIDTH,
  getColumnWeight,
  getPageSpace,
  getPaneWidth,
  TWO_COLUMN_MIN_WIDTH,
} from '#src/Libraries/Layout/LayoutPresets';

describe('CARD_GRID_MIN_ITEM_WIDTH', () => {
  // Content widths beside the closed rail: iPad landscape, iPad portrait, the narrowest medium window.
  it.each([
    [1154, 4],
    [778, 2],
    [664, 2],
  ])('fits %d dp in %d card columns', (width, expected) => {
    expect(getGridColumnCount({width, minItemWidth: CARD_GRID_MIN_ITEM_WIDTH})).toBe(expected);
  });
});

describe('getPaneWidth', () => {
  it.each([
    [840, 340, 375],
    [1124, 393, 393],
    [1154, 400, 404],
    [1320, 400, 430],
    [2200, 400, 430],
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

  it('has room for columns once the page is wide enough', () => {
    expect(onTablet(TWO_COLUMN_MIN_WIDTH - 1)).toBe('single');
    expect(onTablet(TWO_COLUMN_MIN_WIDTH)).toBe('columns');
    expect(onTablet(2000)).toBe('columns');
  });

  it.each([1180, 1194, 1210])('fits two columns beside a list on an 11 inch iPad %d dp wide', windowWidth => {
    const besideRail = windowWidth - 56;
    expect(onTablet(besideRail - getPaneWidth('list', besideRail))).toBe('columns');
  });

  it('is single before the page is measured, and always on a phone layout', () => {
    expect(onTablet(0)).toBe('single');
    expect(getPageSpace({isTabletLayout: false, containerWidth: 2000})).toBe('single');
  });
});
