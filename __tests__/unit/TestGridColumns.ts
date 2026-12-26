import {getGridColumnCount} from '#src/Libraries/Layout/GridColumns';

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
