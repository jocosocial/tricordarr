import {
  buildGridRows,
  findGridAnchorItem,
  findRowForItemIndex,
  getGridColumnCount,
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
    const rows = buildGridRows(items, 3, options);
    expect(rows.map(row => row.cells.map(cell => cell.item.id))).toEqual([['a', 'b'], ['c'], ['d', 'e', 'f'], ['g']]);
    expect(rows.map(row => row.isGroupStart)).toEqual([true, true, true, false]);
    expect(rows.map(row => row.groupKey)).toEqual(['12:00', '12:30', '13:00', '13:00']);
  });

  it('puts one card per row at one column', () => {
    const rows = buildGridRows([item('a', 'x'), item('b', 'x')], 1, options);
    expect(rows.map(row => row.cells.length)).toEqual([1, 1]);
    expect(rows.map(row => row.isGroupStart)).toEqual([true, false]);
  });

  it('treats a bad column count as one', () => {
    expect(buildGridRows([item('a', 'x'), item('b', 'x')], 0, options)).toHaveLength(2);
  });

  it('never reorders or merges apart an unsorted list', () => {
    const rows = buildGridRows([item('a', 'x'), item('b', 'y'), item('c', 'x')], 3, options);
    expect(rows.map(row => row.cells.map(cell => cell.item.id))).toEqual([['a'], ['b'], ['c']]);
    expect(rows.every(row => row.isGroupStart)).toBe(true);
  });

  it('gives every row its own key', () => {
    const rows = buildGridRows([item('a', 'x'), item('b', 'x'), item('c', 'x')], 1, options);
    expect(new Set(rows.map(row => row.key)).size).toBe(3);
  });

  it('gives every card its position in the list', () => {
    const rows = buildGridRows([item('a', 'x'), item('b', 'x'), item('c', 'y')], 2, options);
    expect(rows.map(row => row.cells.map(cell => cell.index))).toEqual([[0, 1], [2]]);
  });

  it('returns nothing for nothing', () => {
    expect(buildGridRows([], 3, options)).toEqual([]);
  });
});

describe('findRowForItemIndex', () => {
  const items = [item('a', 'x'), item('b', 'x'), item('c', 'y'), item('d', 'y'), item('e', 'y')];

  it('finds the row holding an item, whatever the column count', () => {
    expect(findRowForItemIndex(buildGridRows(items, 2, options), 3)).toBe(1);
    expect(findRowForItemIndex(buildGridRows(items, 1, options), 3)).toBe(3);
    expect(findRowForItemIndex(buildGridRows(items, 3, options), 4)).toBe(1);
  });

  it('keeps your place when the columns change', () => {
    const wide = buildGridRows(items, 3, options);
    const firstVisible = wide[1].cells[0].index;
    const narrow = buildGridRows(items, 1, options);
    expect(narrow[findRowForItemIndex(narrow, firstVisible) ?? -1].cells[0].index).toBe(firstVisible);
  });

  it('takes the last row for an item past the end, and nothing for no rows', () => {
    const rows = buildGridRows(items, 2, options);
    expect(findRowForItemIndex(rows, 99)).toBe(rows.length - 1);
    expect(findRowForItemIndex([], 0)).toBeUndefined();
  });
});

describe('findGridAnchorItem', () => {
  const items = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i'].map(id => item(id, 'x'));
  const visible = buildGridRows(items, 3, options).slice(1);

  it('keeps the open item', () => {
    expect(findGridAnchorItem(visible, i => i.id === 'e')).toBe(4);
    expect(findGridAnchorItem(visible, i => i.id === 'i')).toBe(8);
  });

  it('keeps the first visible item when the open one is off screen or nothing is open', () => {
    expect(findGridAnchorItem(visible, i => i.id === 'a')).toBe(3);
    expect(findGridAnchorItem(visible, () => false)).toBe(3);
  });

  it('has nothing to keep before anything has been drawn', () => {
    expect(findGridAnchorItem([], () => true)).toBeUndefined();
  });
});
