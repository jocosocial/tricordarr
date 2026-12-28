import {getFixedGridLayout, getGridColumnCount} from '#src/Libraries/Layout/GridColumns';

describe('getGridColumnCount', () => {
  // Content widths from the window table in the tablet design, rail closed and open, 180 minimum per column.
  it.each([
    [1154, 5],
    [954, 4],
    [778, 3],
    [578, 2],
    [1320, 6],
    [904, 4],
  ])('fits %d dp in %d performer columns', (width, expected) => {
    expect(getGridColumnCount({width, minItemWidth: 180, minColumns: 2})).toBe(expected);
  });

  it('never returns fewer than the minimum', () => {
    expect(getGridColumnCount({width: 200, minItemWidth: 180, minColumns: 2})).toBe(2);
    expect(getGridColumnCount({width: 0, minItemWidth: 180})).toBe(1);
  });

  it('matches the photo stream formula of floor((width - 32 + 16) / 336) at 320 minimum', () => {
    expect(getGridColumnCount({width: 1154, minItemWidth: 320})).toBe(3);
    expect(getGridColumnCount({width: 778, minItemWidth: 320})).toBe(2);
    expect(getGridColumnCount({width: 688, minItemWidth: 320})).toBe(2);
    expect(getGridColumnCount({width: 564, minItemWidth: 320})).toBe(1);
  });
});

describe('getFixedGridLayout', () => {
  const edgePadding = 10;

  // The width beside the rail on iPad mini, 11 inch and 13 inch in landscape, and on the narrowest split, each with
  // its full width columns and what its side pane leaves.
  it.each([
    [1077, 5, 377, 3],
    [1154, 5, 404, 3],
    [1310, 6, 430, 4],
    [840, 4, 375, 2],
  ])('keeps the cells of %d dp in %d columns beside a %d dp pane', (fullWidth, fullColumns, paneWidth, columns) => {
    const full = getFixedGridLayout({width: fullWidth, fullWidth, fullColumns, edgePadding});
    const width = fullWidth - paneWidth;
    const narrowed = getFixedGridLayout({width, fullWidth, fullColumns, edgePadding});
    const cellWidth = (size: number, grid: typeof full) => (size - edgePadding - grid.endPadding) / grid.columns;

    expect(full.columns).toBe(fullColumns);
    expect(full.endPadding).toBeCloseTo(edgePadding);
    expect(narrowed.columns).toBe(columns);
    expect(cellWidth(width, narrowed)).toBeCloseTo(cellWidth(fullWidth, full));
    expect(narrowed.endPadding).toBeGreaterThanOrEqual(edgePadding - 0.001);
  });
});
