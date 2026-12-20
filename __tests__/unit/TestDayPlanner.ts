import moment from 'moment-timezone';

import {DAY_PLANNER_CONFIG, getDayPlannerMetrics} from '#src/Context/Contexts/DayPlannerContext';
import {
  calculateItemLayout,
  getItemsTimelineWindow,
  getMinutesFromDayStartForNow,
  getShutternautCalendarColor,
} from '#src/Context/Providers/DayPlannerProvider';
import type {EventData} from '#src/Structs/ControllerStructs';
import type {DayPlannerItem} from '#src/Types/DayPlanner';

describe('getMinutesFromDayStartForNow', () => {
  const boatTz = 'America/Lower_Princes';
  const dayStart = moment.tz('2025-03-06 03:00', boatTz).toDate();
  const dayEnd = moment.tz('2025-03-07 03:00', boatTz).toDate();
  const dayMinutesMax = DAY_PLANNER_CONFIG.TOTAL_HOURS * 60;

  it('is elapsed time since the day started, not device local wall clock', () => {
    // 10:36 AST with a 03:00 AST day start is 7h 36m = 456 minutes, whatever the device zone.
    const now = moment.tz('2025-03-06 10:36', boatTz).toDate();
    expect(getMinutesFromDayStartForNow(dayStart, dayEnd, now)).toBe(456);
  });

  it('reaches the late-day-flip window after midnight', () => {
    // 02:00 AST the next morning is 23 hours after 03:00 (3AM-3AM displayed day).
    const now = moment.tz('2025-03-07 02:00', boatTz).toDate();
    expect(getMinutesFromDayStartForNow(dayStart, dayEnd, now)).toBe(23 * 60);
  });

  it('keeps the last minute of the day in range and leaves the next day out', () => {
    expect(getMinutesFromDayStartForNow(dayStart, dayEnd, moment.tz('2025-03-07 02:59', boatTz).toDate())).toBe(
      dayMinutesMax - 1,
    );
    expect(getMinutesFromDayStartForNow(dayStart, dayEnd, dayEnd)).toBeNull();
    expect(getMinutesFromDayStartForNow(dayStart, dayEnd, new Date(dayStart.getTime() - 1))).toBeNull();
  });

  it('returns 0 at day start', () => {
    expect(getMinutesFromDayStartForNow(dayStart, dayEnd, dayStart)).toBe(0);
  });
});

describe('getItemsTimelineWindow', () => {
  const tz = 'America/Lower_Princes';
  const at = (value: string) => moment.tz(value, tz).toDate();
  const makeItem = (id: string, start: string, end: string, title = id): DayPlannerItem => ({
    id,
    title,
    startTime: at(start),
    endTime: at(end),
    type: 'event',
    color: 'schedule',
  });
  const windowOf = (items: DayPlannerItem[], compact?: boolean) => {
    const result = getItemsTimelineWindow(items, tz, compact);
    return result && {start: result.dayStart.getTime(), end: result.dayEnd.getTime()};
  };

  it('returns null for no items', () => {
    expect(getItemsTimelineWindow([], tz)).toBeNull();
  });

  it('floors the start to the hour and ceils a partial-hour end to the next hour', () => {
    expect(windowOf([makeItem('a', '2025-03-06 06:20', '2025-03-06 07:30')])).toEqual({
      start: at('2025-03-06 06:00').getTime(),
      end: at('2025-03-06 08:00').getTime(),
    });
  });

  it('keeps an end that is already on the hour', () => {
    expect(windowOf([makeItem('a', '2025-03-06 06:20', '2025-03-06 08:00')])).toEqual({
      start: at('2025-03-06 06:00').getTime(),
      end: at('2025-03-06 08:00').getTime(),
    });
  });

  it('spans items past the old 3AM day boundary', () => {
    const items = [
      makeItem('a', '2025-03-07 02:30', '2025-03-07 03:30'),
      makeItem('b', '2025-03-07 03:15', '2025-03-07 04:00'),
    ];
    expect(windowOf(items)).toEqual({
      start: at('2025-03-07 02:00').getTime(),
      end: at('2025-03-07 04:00').getTime(),
    });
  });

  it('extends a short last item so its minimum-height card fits', () => {
    expect(windowOf([makeItem('a', '2025-03-06 10:00', '2025-03-06 10:15')])).toEqual({
      start: at('2025-03-06 10:00').getTime(),
      end: at('2025-03-06 11:00').getTime(),
    });
  });

  it('measures long Theme events at their compact duration when compacting', () => {
    const items = [makeItem('t', '2025-03-06 08:00', '2025-03-06 20:00', 'Theme: Pajama Day')];
    expect(windowOf(items, true)).toEqual({
      start: at('2025-03-06 08:00').getTime(),
      end: at('2025-03-06 10:00').getTime(),
    });
    expect(windowOf(items, false)).toEqual({
      start: at('2025-03-06 08:00').getTime(),
      end: at('2025-03-06 20:00').getTime(),
    });
  });
});

describe('calculateItemLayout pinned item', () => {
  const tz = 'America/Lower_Princes';
  const at = (value: string) => moment.tz(`2025-03-06 ${value}`, tz).toDate();
  const makeItem = (id: string, start: string, end: string): DayPlannerItem => ({
    id,
    title: id,
    startTime: at(start),
    endTime: at(end),
    type: 'event',
    color: 'schedule',
  });
  const columnsOf = (items: DayPlannerItem[], pinnedItemId?: string) => {
    const layout = calculateItemLayout(items, at('08:00'), at('20:00'), false, pinnedItemId);
    return Object.fromEntries(layout.map(item => [item.id, item.columnIndex]));
  };
  const earlier = makeItem('earlier', '10:00', '11:00');
  const pinned = makeItem('pinned', '10:30', '11:30');
  const later = makeItem('later', '11:00', '12:00');

  it('assigns columns by start time without a pinned item', () => {
    expect(columnsOf([earlier, pinned, later])).toEqual({earlier: 0, pinned: 1, later: 0});
  });

  it('keeps the pinned item in the first column when another item starts before it', () => {
    expect(columnsOf([earlier, pinned, later], 'pinned')).toEqual({earlier: 1, pinned: 0, later: 1});
  });

  it('keeps the pinned item first when an overlapping item has the same start', () => {
    const sameStart = makeItem('sameStart', '10:30', '11:00');
    expect(columnsOf([sameStart, pinned], 'pinned')).toEqual({sameStart: 1, pinned: 0});
  });

  it('still lets items outside the pinned item use the first column', () => {
    const before = makeItem('before', '09:00', '10:00');
    const after = makeItem('after', '11:30', '12:00');
    expect(columnsOf([before, pinned, after], 'pinned')).toEqual({before: 0, pinned: 0, after: 0});
  });

  it('ignores a pinned id that is not displayed', () => {
    expect(columnsOf([earlier, later], 'missing')).toEqual({earlier: 0, later: 0});
  });
});

describe('calculateItemLayout tie-breaks', () => {
  const tz = 'America/Lower_Princes';
  const at = (value: string) => moment.tz(`2025-03-06 ${value}`, tz).toDate();
  const makeItem = (id: string, start: string, end: string, title = id): DayPlannerItem => ({
    id,
    title,
    startTime: at(start),
    endTime: at(end),
    type: 'event',
    color: 'schedule',
  });
  const columnsOf = (items: DayPlannerItem[]) => {
    const layout = calculateItemLayout(items, at('08:00'), at('20:00'), false);
    return Object.fromEntries(layout.map(item => [item.id, item.columnIndex]));
  };

  it('gives the longer of two items with the same start the first column', () => {
    const short = makeItem('short', '10:00', '10:30');
    const long = makeItem('long', '10:00', '12:00');
    expect(columnsOf([short, long])).toEqual({long: 0, short: 1});
  });

  it('orders items with the same times by title, then id, whatever the input order', () => {
    const items = [
      makeItem('c', '10:00', '11:00', 'Bravo'),
      makeItem('b', '10:00', '11:00', 'Alpha'),
      makeItem('a', '10:00', '11:00', 'Alpha'),
    ];
    const expected = {a: 0, b: 1, c: 2};
    expect(columnsOf(items)).toEqual(expected);
    expect(columnsOf([...items].reverse())).toEqual(expected);
    expect(columnsOf([items[1], items[2], items[0]])).toEqual(expected);
  });
});

describe('getShutternautCalendarColor', () => {
  const makeEvent = (title: string, userIsPhotographer: boolean, eventType = 'Gaming'): EventData =>
    ({
      title,
      eventType,
      shutternautData: {needsPhotographer: false, photographers: [], userIsPhotographer},
    }) as unknown as EventData;

  it('is grey when you are photographing, even for team events', () => {
    expect(getShutternautCalendarColor(makeEvent('Gold Team Trivia', true))).toBe('photographer');
  });

  it('keeps team colors for events someone else is photographing', () => {
    expect(getShutternautCalendarColor(makeEvent('Gold Team Trivia', false))).toBe('goldTeam');
    expect(getShutternautCalendarColor(makeEvent('Red Team Trivia', false))).toBe('redTeam');
  });

  it('uses the schedule blue for everything else, shadow events included', () => {
    expect(getShutternautCalendarColor(makeEvent('Karaoke', false))).toBe('schedule');
    expect(getShutternautCalendarColor(makeEvent('Knitting', false, 'Shadow Event'))).toBe('schedule');
  });
});

describe('day planner geometry at a text size', () => {
  const tz = 'America/Lower_Princes';
  const at = (value: string) => moment.tz(`2025-03-06 ${value}`, tz).toDate();
  const item: DayPlannerItem = {
    id: 'a',
    title: 'a',
    startTime: at('10:00'),
    endTime: at('11:00'),
    type: 'event',
    color: 'schedule',
  };

  it('is the base geometry at scale 1', () => {
    const metrics = getDayPlannerMetrics(1);
    expect(metrics.rowHeight).toBe(DAY_PLANNER_CONFIG.ROW_HEIGHT);
    expect(metrics.minEventHeight).toBe(DAY_PLANNER_CONFIG.MIN_EVENT_HEIGHT);
  });

  it('scales card positions and heights by the planner scale', () => {
    const [base] = calculateItemLayout([item], at('08:00'), at('20:00'), false);
    const [scaled] = calculateItemLayout([item], at('08:00'), at('20:00'), false, undefined, getDayPlannerMetrics(1.3));
    expect(scaled.topOffset).toBeCloseTo(base.topOffset * 1.3);
    expect(scaled.height).toBeCloseTo(base.height * 1.3);
  });

  it('keeps the minimum card duration in the timeline window', () => {
    const short = {...item, endTime: at('10:05')};
    const base = getItemsTimelineWindow([short], tz, false);
    const scaled = getItemsTimelineWindow([short], tz, false, getDayPlannerMetrics(1.3));
    expect(scaled?.dayEnd.getTime()).toBe(base?.dayEnd.getTime());
  });
});
