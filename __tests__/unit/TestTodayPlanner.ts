import moment from 'moment-timezone';

import {DAY_PLANNER_CONFIG} from '#src/Context/Contexts/DayPlannerContext';
import type {ShipZones} from '#src/Libraries/Time/ShipTime';
import {
  getTodayPlannerNeighborDay,
  getTodayPlannerNow,
  getTodayPlannerNowLineOffset,
  getTodayPlannerViewportHeight,
  getTodayPlannerWindow,
  TODAY_PLANNER_NOW_LINE_OFFSET,
  TODAY_PLANNER_TABLET_HOURS_AFTER,
  TODAY_PLANNER_VIEWPORT_HEIGHT,
} from '#src/Libraries/TodayPlanner';

import {SHIP_ZONES_2027} from '#tests/fixtures/ShipTimeTables';

const NY = 'America/New_York';
const at = (wallClock: string, tz = NY) => moment.tz(wallClock, tz).toDate();
const minutesToPixels = (minutes: number) =>
  (minutes / DAY_PLANNER_CONFIG.MINUTES_PER_ROW) * DAY_PLANNER_CONFIG.ROW_HEIGHT;

describe('getTodayPlannerWindow', () => {
  it('spans one hour before to two hours after now', () => {
    const now = at('2025-03-05 14:30');
    const win = getTodayPlannerWindow(now, NY);
    expect(win.windowStart).toEqual(at('2025-03-05 13:30'));
    expect(win.windowEnd).toEqual(at('2025-03-05 16:30'));
  });

  it('backs the window with a timeline that starts on an hour and covers the whole window', () => {
    const win = getTodayPlannerWindow(at('2025-03-05 14:30'), NY);
    expect(win.timelineStart).toEqual(at('2025-03-05 13:00'));
    expect(win.timelineEnd.getTime()).toBeGreaterThanOrEqual(win.windowEnd.getTime());
    expect((win.timelineEnd.getTime() - win.timelineStart.getTime()) % (60 * 60 * 1000)).toBe(0);
  });

  it('scrolls so that now sits one third down the viewport', () => {
    const now = at('2025-03-05 14:30');
    const win = getTodayPlannerWindow(now, NY);
    // 30 minutes into the 13:00 timeline hour.
    expect(win.scrollOffset).toBe(minutesToPixels(30));
    const nowLine = minutesToPixels((now.getTime() - win.timelineStart.getTime()) / 60000) - win.scrollOffset;
    expect(nowLine).toBe(TODAY_PLANNER_NOW_LINE_OFFSET);
    expect(nowLine).toBe(TODAY_PLANNER_VIEWPORT_HEIGHT / 3);
  });

  it('shows more hours after now on a tablet, from the same start', () => {
    const now = at('2025-03-05 14:59');
    const {rowHeight, hoursAfter} = {
      rowHeight: DAY_PLANNER_CONFIG.ROW_HEIGHT,
      hoursAfter: TODAY_PLANNER_TABLET_HOURS_AFTER,
    };
    const win = getTodayPlannerWindow(now, NY, rowHeight, hoursAfter);
    expect(win.windowStart).toEqual(getTodayPlannerWindow(now, NY).windowStart);
    expect(win.windowEnd).toEqual(at('2025-03-05 18:59'));
    expect(win.timelineEnd.getTime()).toBeGreaterThanOrEqual(win.windowEnd.getTime());
    expect(getTodayPlannerViewportHeight(rowHeight, hoursAfter)).toBe(minutesToPixels(5 * 60));
  });

  it('has no scroll offset on the hour and slides a row per 15 minutes', () => {
    expect(getTodayPlannerWindow(at('2025-03-05 14:00'), NY).scrollOffset).toBe(0);
    expect(getTodayPlannerWindow(at('2025-03-05 14:15'), NY).scrollOffset).toBe(DAY_PLANNER_CONFIG.ROW_HEIGHT);
    expect(getTodayPlannerWindow(at('2025-03-05 14:59'), NY).scrollOffset).toBe(minutesToPixels(59));
  });

  it('crosses the 3 AM boundary without changing the window', () => {
    const win = getTodayPlannerWindow(at('2025-03-06 02:30'), NY);
    expect(win.windowStart).toEqual(at('2025-03-06 01:30'));
    expect(win.windowEnd).toEqual(at('2025-03-06 04:30'));
    expect(win.timelineStart).toEqual(at('2025-03-06 01:00'));
    expect(win.scrollOffset).toBe(minutesToPixels(30));
  });

  it('floors the timeline to a local hour in a half-hour zone, keeping the same absolute window', () => {
    const now = at('2025-03-05 10:45', 'Asia/Kolkata');
    const kolkata = getTodayPlannerWindow(now, 'Asia/Kolkata');
    expect(kolkata.timelineStart).toEqual(at('2025-03-05 09:00', 'Asia/Kolkata'));
    expect(kolkata.scrollOffset).toBe(minutesToPixels(45));
    const newYork = getTodayPlannerWindow(now, NY);
    expect(newYork.windowStart).toEqual(kolkata.windowStart);
    expect(newYork.windowEnd).toEqual(kolkata.windowEnd);
    // 09:45 IST is 00:15 EDT, so the New York timeline starts at 00:00 EDT, 15 minutes before the window.
    expect(newYork.scrollOffset).toBe(minutesToPixels(15));
  });

  it('uses the zone the ship is in after a zone change', () => {
    // The ship moves from Eastern to Central at 12:00 EST (11:00 CST, same instant), and now is 12:20 EST.
    const now = new Date(at('2025-01-15 12:00').getTime() + 20 * 60000);
    const central = getTodayPlannerWindow(now, 'America/Chicago');
    expect(central.windowStart).toEqual(at('2025-01-15 11:20'));
    expect(central.timelineStart).toEqual(at('2025-01-15 10:00', 'America/Chicago'));
    expect(central.scrollOffset).toBe(minutesToPixels(20));
  });
});

describe('getTodayPlannerNow', () => {
  // A Saturday-to-Saturday cruise with the port and ship on Eastern time.
  const start = at('2025-03-01 00:00');
  const end = at('2025-03-08 00:00');
  const options = {dayBoundaryHour: 3};
  const zones: ShipZones = {portTimeZoneID: NY};

  it('is the real current instant during the cruise', () => {
    const now = at('2025-03-05 14:30');
    const result = getTodayPlannerNow(now, start, end, zones, options);
    expect(result.cruiseDay).toBe(5);
    expect(result.apparentNow).toEqual(now);
    expect(result.dayStart).toEqual(at('2025-03-05 03:00'));
    expect(result.timeZoneID).toBe(NY);
  });

  it('keeps the previous day before the flip', () => {
    const now = at('2025-03-06 02:30');
    const result = getTodayPlannerNow(now, start, end, zones, options);
    expect(result.cruiseDay).toBe(5);
    expect(result.apparentNow).toEqual(now);
  });

  it('maps an off-season date onto the same weekday and time of day of the cruise week', () => {
    // Wednesday 2025-08-13 is a Wednesday like cruise day 5 (2025-03-05).
    const now = at('2025-08-13 14:30');
    const result = getTodayPlannerNow(now, start, end, zones, options);
    expect(result.cruiseDay).toBe(5);
    expect(result.apparentNow).toEqual(at('2025-03-05 14:30'));
    expect(result.dayStart).toEqual(at('2025-03-05 03:00'));
  });

  it('maps the small hours off season to the previous virtual day', () => {
    // 01:00 Thursday 2025-08-14 is still Wednesday's cruise day with a 3 AM boundary, so cruise day 5.
    const result = getTodayPlannerNow(at('2025-08-14 01:00'), start, end, zones, options);
    expect(result.cruiseDay).toBe(5);
    expect(result.apparentNow).toEqual(at('2025-03-06 01:00'));
  });

  it('uses midnight as the day start when the day boundary hour is 0', () => {
    const result = getTodayPlannerNow(at('2025-08-13 14:30'), start, end, zones, {...options, dayBoundaryHour: 0});
    expect(result.dayStart).toEqual(at('2025-03-05 00:00'));
    expect(result.apparentNow).toEqual(at('2025-03-05 14:30'));
  });

  it('uses the ship zone on that day', () => {
    const ship = 'America/Puerto_Rico';
    const shipZones: ShipZones = {
      portTimeZoneID: NY,
      records: [{activeDate: '2000-01-01T00:00:00Z', timeZoneID: ship}],
    };
    const result = getTodayPlannerNow(at('2025-08-13 14:30', ship), start, end, shipZones, options);
    expect(result.timeZoneID).toBe(ship);
    expect(result.apparentNow).toEqual(at('2025-03-05 14:30', ship));
  });
});

describe('getTodayPlannerNow across the 2027 zone changes', () => {
  const start = new Date('2027-02-20T05:00:00Z');
  const end = new Date('2027-02-27T05:00:00Z');
  const options = {dayBoundaryHour: 0};

  it('is the real instant in the second pass of the repeated hour, not an hour behind', () => {
    // 06:30Z on Feb 25 is 01:30 EST, the second time the clocks read 01:30.
    const now = new Date('2027-02-25T06:30:00Z');
    const result = getTodayPlannerNow(now, start, end, SHIP_ZONES_2027, options);
    expect(result.apparentNow).toEqual(now);
    expect(result.cruiseDay).toBe(6);
  });

  it('is the real instant after the change on a boundary-3 day too', () => {
    const now = new Date('2027-02-25T06:30:00Z');
    expect(getTodayPlannerNow(now, start, end, SHIP_ZONES_2027, {dayBoundaryHour: 3}).apparentNow).toEqual(now);
  });

  it('maps an off-season Thursday small hour onto the AST/EST wall clock of the mapped day', () => {
    // 01:30 on a December Thursday is cruise day 6 (Thu Feb 25) with no boundary. Mapped: 01:30 on Feb 25, the first pass.
    const result = getTodayPlannerNow(new Date('2026-12-24T06:30:00Z'), start, end, SHIP_ZONES_2027, options);
    expect(result.cruiseDay).toBe(6);
    expect(result.apparentNow).toEqual(new Date('2027-02-25T05:30:00Z'));
  });
});

describe('getTodayPlannerNeighborDay', () => {
  const start = at('2025-03-01 00:00');
  const end = at('2025-03-08 00:00');
  const options = {dayBoundaryHour: 3};
  const neighborFor = (wallClock: string) => {
    const result = getTodayPlannerNow(at(wallClock), start, end, {portTimeZoneID: NY}, options);
    const win = getTodayPlannerWindow(result.apparentNow, result.timeZoneID);
    return getTodayPlannerNeighborDay(win, result.dayStart, result.dayEnd, result.cruiseDay, 8);
  };

  it('needs no neighbor in the middle of a day', () => {
    expect(neighborFor('2025-03-05 14:30')).toBeNull();
  });

  it('needs the next day when the window runs past the 3 AM boundary', () => {
    // 01:30 on Mar 6 is cruise day 5; the window runs to 04:30, which is day 6.
    expect(neighborFor('2025-03-06 01:30')).toBe(6);
  });

  it('needs the previous day just after the flip', () => {
    // 03:30 on Mar 6 is cruise day 6; the window starts at 02:30, which is still day 5.
    expect(neighborFor('2025-03-06 03:30')).toBe(5);
  });

  it('needs no neighbor exactly when the window fits inside the day', () => {
    expect(neighborFor('2025-03-06 04:00')).toBeNull();
    expect(neighborFor('2025-03-06 00:59')).toBeNull();
  });

  it('skips a neighbor that is not a day of the cruise', () => {
    const win = getTodayPlannerWindow(at('2025-03-01 03:30'), NY);
    expect(getTodayPlannerNeighborDay(win, at('2025-03-01 03:00'), at('2025-03-02 03:00'), 1, 8)).toBeNull();
  });
});

describe('Today planner geometry at a row height', () => {
  it('scales the viewport and keeps the now line a third of the way down', () => {
    expect(getTodayPlannerViewportHeight()).toBe(TODAY_PLANNER_VIEWPORT_HEIGHT);
    const rowHeight = DAY_PLANNER_CONFIG.ROW_HEIGHT * 1.3;
    expect(getTodayPlannerViewportHeight(rowHeight)).toBeCloseTo(TODAY_PLANNER_VIEWPORT_HEIGHT * 1.3);
    expect(getTodayPlannerNowLineOffset(rowHeight)).toBeCloseTo(getTodayPlannerViewportHeight(rowHeight) / 3);
  });

  it('scales the scroll offset with the row height', () => {
    const rowHeight = DAY_PLANNER_CONFIG.ROW_HEIGHT * 1.3;
    expect(getTodayPlannerWindow(at('2025-03-05 14:15'), NY, rowHeight).scrollOffset).toBe(rowHeight);
  });
});
