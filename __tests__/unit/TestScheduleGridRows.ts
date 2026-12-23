import {
  buildGridRows,
  findRowForItemIndex,
  getGridColumnCount,
  isLongItem,
  partitionLongItems,
} from '#src/Libraries/ScheduleGridRows';

interface TestItem {
  id: string;
  group: string;
  startTime?: string;
  endTime?: string;
}

const item = (id: string, group: string, startTime?: string, endTime?: string): TestItem => ({
  id,
  group,
  startTime,
  endTime,
});

const options = {getGroupKey: (i: TestItem) => i.group, getItemKey: (i: TestItem) => i.id};

const toCells = (items: TestItem[]) => items.map((i, index) => ({item: i, index}));

describe('getGridColumnCount', () => {
  it('fits floor((width - 120 + 10) / 270) cards', () => {
    expect(getGridColumnCount(1210 - 56)).toBe(3); // The wireframe's landscape iPad beside the rail.
    expect(getGridColumnCount(830)).toBe(2);
    expect(getGridColumnCount(1400)).toBe(4);
  });

  it('flips exactly at the boundary', () => {
    expect(getGridColumnCount(110 + 270 * 2)).toBe(2);
    expect(getGridColumnCount(110 + 270 * 2 - 1)).toBe(1);
  });

  it('is never less than one', () => {
    expect(getGridColumnCount(0)).toBe(1);
    expect(getGridColumnCount(200)).toBe(1);
    expect(getGridColumnCount(-50)).toBe(1);
  });
});

describe('isLongItem', () => {
  it('is long only when it runs more than four hours', () => {
    expect(isLongItem({startTime: '2027-02-21T12:00:00Z', endTime: '2027-02-21T16:00:00Z'})).toBe(false);
    expect(isLongItem({startTime: '2027-02-21T12:00:00Z', endTime: '2027-02-21T16:00:01Z'})).toBe(true);
  });

  it('measures elapsed time, so a skipped hour is not counted', () => {
    // 2 AM to 7 AM on the wall clock, but the ship's clocks jump an hour inside it: four elapsed hours.
    expect(isLongItem({startTime: '2027-03-14T07:00:00Z', endTime: '2027-03-14T11:00:00Z'})).toBe(false);
  });

  it('is never long without both times or with a bad one', () => {
    expect(isLongItem({startTime: '2027-02-21T12:00:00Z'})).toBe(false);
    expect(isLongItem({endTime: '2027-02-21T12:00:00Z'})).toBe(false);
    expect(isLongItem({startTime: 'nope', endTime: '2027-02-21T12:00:00Z'})).toBe(false);
  });
});

describe('partitionLongItems', () => {
  const short = item('a', '12:00', '2027-02-21T12:00:00Z', '2027-02-21T13:00:00Z');
  const long = item('b', '12:00', '2027-02-21T00:00:00Z', '2027-02-21T23:00:00Z');
  const short2 = item('c', '13:00', '2027-02-21T13:00:00Z', '2027-02-21T14:00:00Z');

  it('moves long items to the strip and keeps every position', () => {
    const {regular, long: folded} = partitionLongItems([short, long, short2], true);
    expect(folded).toEqual([{item: long, index: 1}]);
    expect(regular).toEqual([
      {item: short, index: 0},
      {item: short2, index: 2},
    ]);
  });

  it('folds nothing when asked not to', () => {
    const {regular, long: folded} = partitionLongItems([short, long], false);
    expect(folded).toEqual([]);
    expect(regular.map(cell => cell.index)).toEqual([0, 1]);
  });
});

describe('buildGridRows', () => {
  it('groups by start time and splits each group into rows of N', () => {
    const items = [
      item('a', '12:00'),
      item('b', '12:00'),
      item('c', '12:30'),
      item('d', '13:00'),
      item('e', '13:00'),
      item('f', '13:00'),
      item('g', '13:00'),
    ];
    const rows = buildGridRows(toCells(items), 3, options);
    expect(rows.map(row => row.cells.map(cell => cell.item.id))).toEqual([['a', 'b'], ['c'], ['d', 'e', 'f'], ['g']]);
    expect(rows.map(row => row.isGroupStart)).toEqual([true, true, true, false]);
    expect(rows.map(row => row.groupKey)).toEqual(['12:00', '12:30', '13:00', '13:00']);
  });

  it('puts one card per row at one column', () => {
    const rows = buildGridRows(toCells([item('a', 'x'), item('b', 'x')]), 1, options);
    expect(rows.map(row => row.cells.length)).toEqual([1, 1]);
    expect(rows.map(row => row.isGroupStart)).toEqual([true, false]);
  });

  it('treats a bad column count as one', () => {
    expect(buildGridRows(toCells([item('a', 'x'), item('b', 'x')]), 0, options)).toHaveLength(2);
  });

  it('never reorders or merges apart an unsorted list', () => {
    const rows = buildGridRows(toCells([item('a', 'x'), item('b', 'y'), item('c', 'x')]), 3, options);
    expect(rows.map(row => row.cells.map(cell => cell.item.id))).toEqual([['a'], ['b'], ['c']]);
    expect(rows.every(row => row.isGroupStart)).toBe(true);
  });

  it('gives every row its own key', () => {
    const rows = buildGridRows(toCells([item('a', 'x'), item('b', 'x'), item('c', 'x')]), 1, options);
    expect(new Set(rows.map(row => row.key)).size).toBe(3);
  });

  it('keeps the original index of cells that skipped the strip', () => {
    const rows = buildGridRows([{item: item('c', 'x'), index: 2}], 2, options);
    expect(rows[0].cells[0].index).toBe(2);
  });

  it('returns nothing for nothing', () => {
    expect(buildGridRows([], 3, options)).toEqual([]);
  });
});

describe('findRowForItemIndex', () => {
  const items = [item('a', 'x'), item('b', 'x'), item('c', 'y'), item('d', 'y'), item('e', 'y')];
  const cells = toCells(items);

  it('finds the row holding an item, whatever the column count', () => {
    expect(findRowForItemIndex(buildGridRows(cells, 2, options), 3)).toBe(1);
    expect(findRowForItemIndex(buildGridRows(cells, 1, options), 3)).toBe(3);
    expect(findRowForItemIndex(buildGridRows(cells, 3, options), 4)).toBe(1);
  });

  it('keeps your place when the columns change', () => {
    const wide = buildGridRows(cells, 3, options);
    const firstVisible = wide[1].cells[0].index;
    const narrow = buildGridRows(cells, 1, options);
    expect(narrow[findRowForItemIndex(narrow, firstVisible) ?? -1].cells[0].index).toBe(firstVisible);
  });

  it('takes the next row for an item that is in the strip', () => {
    const rows = buildGridRows([cells[0], cells[2], cells[3]], 2, options);
    expect(findRowForItemIndex(rows, 1)).toBe(1);
  });

  it('takes the last row for an item past the end, and nothing for no rows', () => {
    const rows = buildGridRows(cells, 2, options);
    expect(findRowForItemIndex(rows, 99)).toBe(rows.length - 1);
    expect(findRowForItemIndex([], 0)).toBeUndefined();
  });
});
