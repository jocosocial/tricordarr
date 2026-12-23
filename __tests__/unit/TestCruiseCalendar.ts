/**
 * @jest-environment <rootDir>/tests/environments/DeviceZoneEnvironment.js
 */
import {formatCruiseDay, getCruiseCalendar} from '#src/Libraries/Time/CruiseCalendar';

import {SHIP_ZONES_2027, withDeviceZone} from '#tests/fixtures/ShipTimeTables';

// The zones the plan names, plus the ship's own and a half-hour zone.
const PROCESS_ZONES = ['America/Chicago', 'America/Los_Angeles', 'Asia/Kolkata', 'UTC', 'America/New_York'];
const startDate = new Date('2027-02-20T05:00:00Z');
const calendar = (now: string, dayBoundaryHour: number = 3) =>
  getCruiseCalendar({now: new Date(now), startDate, cruiseLength: 8, zones: SHIP_ZONES_2027, dayBoundaryHour});

describe('getCruiseCalendar under a non-UTC process zone', () => {
  it.each(PROCESS_ZONES)('names the day buttons Sat Feb 20 to Sat Feb 27 under %s', zone => {
    withDeviceZone(zone, () => {
      const {cruiseDays} = calendar('2027-02-21T20:00:00Z');
      expect(cruiseDays).toHaveLength(8);
      expect(cruiseDays.map(day => day.cruiseDay)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
      expect(cruiseDays.map(day => formatCruiseDay(day, 'America/New_York', 'ddd MMM DD'))).toEqual([
        'Sat Feb 20',
        'Sun Feb 21',
        'Mon Feb 22',
        'Tue Feb 23',
        'Wed Feb 24',
        'Thu Feb 25',
        'Fri Feb 26',
        'Sat Feb 27',
      ]);
    });
  });

  it.each(PROCESS_ZONES)('is cruise day 2 at Sunday Feb 21 15:00 ship time under %s', zone => {
    withDeviceZone(zone, () => {
      // 15:00 EST is 20:00Z.
      const result = calendar('2027-02-21T20:00:00Z');
      expect(result.cruiseDayToday).toBe(2);
      expect(result.adjustedCruiseDayToday).toBe(2);
      expect(result.cruiseDayIndex).toBe(1);
      expect(result.adjustedCruiseDayIndex).toBe(1);
    });
  });

  it.each(PROCESS_ZONES)('counts the days before the sailing from the port calendar under %s', zone => {
    withDeviceZone(zone, () => {
      // Noon Feb 10 EST.
      const result = calendar('2027-02-10T17:00:00Z');
      expect(result.cruiseDayIndex).toBe(-10);
      expect(result.daysSince).toBe(-18);
    });
  });
});

describe('getCruiseCalendar across the zone changes', () => {
  it('follows the ship zone at now, not the port zone', () => {
    // 00:30 Wed Feb 24 AST is 04:30Z. The calendar day is Wed (day 5); before the 3 AM boundary it is still Tuesday.
    const result = calendar('2027-02-24T04:30:00Z');
    expect(result.cruiseDayToday).toBe(5);
    expect(result.adjustedCruiseDayToday).toBe(4);
    expect(result.cruiseDayIndex).toBe(4);
    expect(result.adjustedCruiseDayIndex).toBe(3);
  });

  it('rolls the adjusted day at 03:00 on the ship clocks on either side of the change', () => {
    // 02:59 and 03:00 AST on Wed Feb 24.
    expect(calendar('2027-02-24T06:59:00Z').adjustedCruiseDayToday).toBe(4);
    expect(calendar('2027-02-24T07:00:00Z').adjustedCruiseDayToday).toBe(5);
    // 02:59 and 03:00 EST on Thu Feb 25, after the clocks went back (07:59Z and 08:00Z).
    expect(calendar('2027-02-25T07:59:00Z').adjustedCruiseDayToday).toBe(5);
    expect(calendar('2027-02-25T08:00:00Z').adjustedCruiseDayToday).toBe(6);
  });

  it('is the same cruise day throughout the repeated hour', () => {
    expect(calendar('2027-02-25T05:30:00Z', 0).cruiseDayToday).toBe(6);
    expect(calendar('2027-02-25T06:30:00Z', 0).cruiseDayToday).toBe(6);
  });

  it('maps the days after the sailing onto the sailing week, and keeps the end date exclusive', () => {
    // Debarkation day (Saturday Feb 27, the exclusive end) maps onto day 1 by design (docs/conventions/concepts/time.md), as does the Saturday
    // after it. Friday Feb 26 is the last day inside the sailing, day 7.
    expect(calendar('2027-03-06T20:00:00Z').cruiseDayToday).toBe(1);
    expect(calendar('2027-02-27T20:00:00Z').cruiseDayToday).toBe(1);
    expect(calendar('2027-02-26T20:00:00Z').cruiseDayToday).toBe(7);
    expect(calendar('2027-02-27T20:00:00Z').endDate.toISOString()).toBe('2027-02-27T05:00:00.000Z');
  });
});

describe('getCruiseCalendar calendar arithmetic in the port zone', () => {
  it('puts each day at port midnight across the port zone own DST change', () => {
    // Sailing Thu Mar 7 2024 for 8 days. US DST began at 02:00 on Sun Mar 10.
    const result = getCruiseCalendar({
      now: new Date('2024-03-08T17:00:00Z'),
      startDate: new Date('2024-03-07T05:00:00Z'),
      cruiseLength: 8,
      zones: {portTimeZoneID: 'America/New_York', records: []},
      dayBoundaryHour: 3,
    });
    expect(result.cruiseDays.map(day => day.date.toISOString())).toEqual([
      '2024-03-07T05:00:00.000Z',
      '2024-03-08T05:00:00.000Z',
      '2024-03-09T05:00:00.000Z',
      '2024-03-10T05:00:00.000Z',
      '2024-03-11T04:00:00.000Z',
      '2024-03-12T04:00:00.000Z',
      '2024-03-13T04:00:00.000Z',
      '2024-03-14T04:00:00.000Z',
    ]);
    expect(result.endDate.toISOString()).toBe('2024-03-14T04:00:00.000Z');
    expect(result.cruiseDayToday).toBe(2);
  });
});
