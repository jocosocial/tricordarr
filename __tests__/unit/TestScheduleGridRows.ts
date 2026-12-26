import {TimeZoneLabelMode} from '#src/Enums/TimeZoneLabelMode';
import {getTimeMarker} from '#src/Libraries/DateTime';
import {getScheduleListDay, getScheduleListDayDivider} from '#src/Libraries/Schedule';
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

describe('day bands', () => {
  const ny = 'America/New_York';
  const pr = 'America/Puerto_Rico';

  it("is the ship's date at the item's start, in the zone in force then", () => {
    // 1:00 PM GMT-5 on Sunday.
    expect(getScheduleListDay('2027-02-21T18:00:00Z', ny, 3)).toEqual({key: '2027-02-21', label: 'Sunday Feb 21st'});
    expect(getScheduleListDay('2027-02-21T18:00:00Z', ny, 3, false).label).toBe('Feb 21st');
  });

  it('counts the hours before the day boundary as the night before, as the day picker does', () => {
    // 1:00 AM GMT-5 on Monday belongs to Sunday.
    expect(getScheduleListDay('2027-02-22T06:00:00Z', ny, 3).key).toBe('2027-02-21');
    // 2:59 AM is Sunday's last minute, and 3:00 AM is Monday's first.
    expect(getScheduleListDay('2027-02-22T07:59:00Z', ny, 3).key).toBe('2027-02-21');
    expect(getScheduleListDay('2027-02-22T08:00:00Z', ny, 3).key).toBe('2027-02-22');
    // With no boundary, midnight starts the day.
    expect(getScheduleListDay('2027-02-22T06:00:00Z', ny, 0).key).toBe('2027-02-22');
  });

  it("reads the item's own zone, so one instant can be two days in two zones", () => {
    // 2:30 AM GMT-5 is still Sunday night; 3:30 AM GMT-4 is Monday.
    expect(getScheduleListDay('2027-02-22T07:30:00Z', ny, 3).key).toBe('2027-02-21');
    expect(getScheduleListDay('2027-02-22T07:30:00Z', pr, 3).key).toBe('2027-02-22');
  });

  it('keeps a late night item in the group of the day before', () => {
    const events = [
      {id: 'a', startTime: '2027-02-21T18:00:00Z'},
      {id: 'b', startTime: '2027-02-22T03:00:00Z'},
      {id: 'c', startTime: '2027-02-22T06:00:00Z'},
      {id: 'd', startTime: '2027-02-22T15:00:00Z'},
    ];
    const rows = buildGridRows(events, 3, {
      getGroupKey: e => getScheduleListDay(e.startTime, ny, 3).key,
      getItemKey: e => e.id,
    });
    expect(rows.map(row => row.cells.map(cell => cell.item.id))).toEqual([['a', 'b', 'c'], ['d']]);
  });

  /**
   * A week of items in start order, in the 2027 sailing's zones (`SHIP_ZONES_2027`): EST, AST from 2:00 AM on Tue Feb 23,
   * EST again from 2:00 AM AST on Thu Feb 25. Each is named for the day it belongs to.
   */
  const week = [
    // Embarkation day, and its night.
    {id: 'sat-afternoon', startTime: '2027-02-20T21:00:00Z', timeZoneID: ny},
    {id: 'sat-0259', startTime: '2027-02-21T07:59:00Z', timeZoneID: ny},
    {id: 'sun-0300', startTime: '2027-02-21T08:00:00Z', timeZoneID: ny},
    // The clocks go forward: 1:30 AM EST is Monday night, 3:00 AM AST (an instant that is also 2:00 AM EST) is Tuesday.
    {id: 'mon-0130', startTime: '2027-02-23T06:30:00Z', timeZoneID: ny},
    {id: 'tue-0300', startTime: '2027-02-23T07:00:00Z', timeZoneID: pr},
    // The clocks go back: both passes of 1:30 AM and 2:59 AM EST are Wednesday night, 3:00 AM EST is Thursday.
    {id: 'wed-0130-ast', startTime: '2027-02-25T05:30:00Z', timeZoneID: pr},
    {id: 'wed-0130-est', startTime: '2027-02-25T06:30:00Z', timeZoneID: ny},
    {id: 'wed-0259', startTime: '2027-02-25T07:59:00Z', timeZoneID: ny},
    {id: 'thu-0300', startTime: '2027-02-25T08:00:00Z', timeZoneID: ny},
    // The last night, and debarkation morning.
    {id: 'fri-0100', startTime: '2027-02-27T06:00:00Z', timeZoneID: ny},
    {id: 'sat-0700', startTime: '2027-02-27T12:00:00Z', timeZoneID: ny},
  ];

  it('files every item under its day across the zone changes and on the first and last day', () => {
    expect(week.map(e => getScheduleListDay(e.startTime, e.timeZoneID, 3).key)).toEqual([
      '2027-02-20',
      '2027-02-20',
      '2027-02-21',
      '2027-02-22',
      '2027-02-23',
      '2027-02-24',
      '2027-02-24',
      '2027-02-24',
      '2027-02-25',
      '2027-02-26',
      '2027-02-27',
    ]);
  });

  it("divides the phone's single column list where the grid starts a band, with the same labels", () => {
    const rows = buildGridRows(week, 4, {
      getGroupKey: e => getScheduleListDay(e.startTime, e.timeZoneID, 3).key,
      getItemKey: e => e.id,
    });
    const gridBands = rows
      .filter(row => row.isGroupStart)
      .map(row => {
        const first = row.cells[0].item;
        return [first.id, getScheduleListDay(first.startTime, first.timeZoneID, 3).label];
      });
    const phoneDividers = week.flatMap((e, index) => {
      const label = getScheduleListDayDivider(week[index - 1], e, 3);
      return label ? [[e.id, label]] : [];
    });
    expect(phoneDividers).toEqual(gridBands);
    expect(phoneDividers).toEqual([
      ['sat-afternoon', 'Saturday Feb 20th'],
      ['sun-0300', 'Sunday Feb 21st'],
      ['mon-0130', 'Monday Feb 22nd'],
      ['tue-0300', 'Tuesday Feb 23rd'],
      ['wed-0130-ast', 'Wednesday Feb 24th'],
      ['thu-0300', 'Thursday Feb 25th'],
      ['fri-0100', 'Friday Feb 26th'],
      ['sat-0700', 'Saturday Feb 27th'],
    ]);
  });

  it('leaves the clock time of an item under the night before as it is', () => {
    // Under Friday's divider, but it still starts at 1:00 AM on Saturday.
    expect(getTimeMarker('2027-02-27T06:00:00Z', ny, true, TimeZoneLabelMode.hidden)).toBe('Saturday 01:00 AM');
  });
});

describe('getScheduleListDayDivider', () => {
  const ny = 'America/New_York';

  it('labels the first item, and leaves out the day of the week when asked', () => {
    expect(getScheduleListDayDivider(undefined, {startTime: '2027-02-22T06:00:00Z', timeZoneID: ny}, 3)).toBe(
      'Sunday Feb 21st',
    );
    expect(getScheduleListDayDivider(undefined, {startTime: '2027-02-22T06:00:00Z', timeZoneID: ny}, 3, false)).toBe(
      'Feb 21st',
    );
  });

  it('needs no divider between two items of the same day, even across midnight', () => {
    const late = {startTime: '2027-02-22T04:30:00Z', timeZoneID: ny};
    const afterMidnight = {startTime: '2027-02-22T06:00:00Z', timeZoneID: ny};
    expect(getScheduleListDayDivider(late, afterMidnight, 3)).toBeUndefined();
    expect(getScheduleListDayDivider(late, afterMidnight, 0)).toBe('Monday Feb 22nd');
  });

  it('places nothing it has no start or zone for', () => {
    const placed = {startTime: '2027-02-22T18:00:00Z', timeZoneID: ny};
    expect(getScheduleListDayDivider(undefined, {startTime: '2027-02-22T18:00:00Z'}, 3)).toBeUndefined();
    expect(getScheduleListDayDivider({startTime: '2027-02-21T18:00:00Z'}, placed, 3)).toBeUndefined();
    expect(getScheduleListDayDivider(placed, {timeZoneID: ny}, 3)).toBeUndefined();
  });
});
