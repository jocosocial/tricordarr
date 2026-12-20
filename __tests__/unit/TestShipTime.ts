/**
 * @jest-environment <rootDir>/tests/environments/DeviceZoneEnvironment.js
 */
import {
  addMinutesToWallClock,
  formatWallClock,
  parseWallClock,
  pickerDateToWallClock,
  resolveShipWallClock,
  tzAtTime,
  type WallClock,
  wallClockDiffMinutes,
  wallClockOfInstant,
  wallClockToPickerDate,
} from '#src/Libraries/Time/ShipTime';

import {DEVICE_ZONES, SHIP_ZONES_2022, SHIP_ZONES_2027, withDeviceZone} from '#tests/fixtures/ShipTimeTables';

const wc = (year: number, month: number, day: number, hours: number, minutes: number = 0): WallClock => ({
  year,
  month,
  day,
  hours,
  minutes,
});
const NY = 'America/New_York';
const PR = 'America/Puerto_Rico';

describe('tzAtTime', () => {
  const at = (iso: string) => tzAtTime(SHIP_ZONES_2027.records, NY, new Date(iso));

  it('is the port zone before the first row and with no table', () => {
    expect(tzAtTime(SHIP_ZONES_2027.records, 'America/Halifax', new Date('2027-02-01T00:00:00Z'))).toBe(
      'America/Halifax',
    );
    expect(tzAtTime(undefined, 'America/Halifax', new Date('2027-02-23T08:00:00Z'))).toBe('America/Halifax');
  });

  it('switches exactly at each row, one second before, at and after', () => {
    expect(at('2027-02-23T06:59:59Z')).toBe(NY);
    expect(at('2027-02-23T07:00:00Z')).toBe(PR);
    expect(at('2027-02-23T07:00:01Z')).toBe(PR);
    expect(at('2027-02-25T05:59:59Z')).toBe(PR);
    expect(at('2027-02-25T06:00:00Z')).toBe(NY);
  });

  it('does not need the table sorted, and the last row holds forever', () => {
    const shuffled = [...SHIP_ZONES_2027.records!].reverse();
    expect(tzAtTime(shuffled, NY, new Date('2027-02-24T12:00:00Z'))).toBe(PR);
    expect(tzAtTime(shuffled, NY, new Date('2030-01-01T00:00:00Z'))).toBe(NY);
  });
});

describe('wall clock helpers', () => {
  it('formats and parses the same string', () => {
    expect(formatWallClock(wc(2027, 2, 24, 14, 5))).toBe('2027-02-24T14:05:00');
    expect(parseWallClock('2027-02-24T14:05:00')).toEqual(wc(2027, 2, 24, 14, 5));
    expect(parseWallClock('2027-02-24T14:05')).toEqual(wc(2027, 2, 24, 14, 5));
    expect(parseWallClock('2027-02-24T14:05:33.123')).toEqual(wc(2027, 2, 24, 14, 5));
  });

  it('rejects an instant, a date alone and impossible values', () => {
    expect(parseWallClock('2027-02-24T19:00:00Z')).toBeUndefined();
    expect(parseWallClock('2027-02-24T19:00:00.000Z')).toBeUndefined();
    expect(parseWallClock('2027-02-24T14:00:00-04:00')).toBeUndefined();
    expect(parseWallClock('2027-02-24')).toBeUndefined();
    expect(parseWallClock('2027-02-30T10:00:00')).toBeUndefined();
    expect(parseWallClock('2027-02-24T24:00:00')).toBeUndefined();
    expect(parseWallClock('2027-13-01T10:00:00')).toBeUndefined();
    expect(parseWallClock('')).toBeUndefined();
  });

  it('adds minutes on the calendar across midnight and month ends', () => {
    expect(addMinutesToWallClock(wc(2027, 2, 28, 23, 30), 60)).toEqual(wc(2027, 3, 1, 0, 30));
    expect(addMinutesToWallClock(wc(2027, 2, 24, 14, 0), -90)).toEqual(wc(2027, 2, 24, 12, 30));
    expect(wallClockDiffMinutes(wc(2027, 2, 24, 14), wc(2027, 2, 25, 1, 30))).toBe(690);
  });

  it('reads the wall clock of an instant in a zone, not the device zone', () => {
    expect(wallClockOfInstant('2027-02-24T18:00:00Z', PR)).toEqual(wc(2027, 2, 24, 14));
    expect(wallClockOfInstant(new Date('2027-02-24T18:00:00Z'), NY)).toEqual(wc(2027, 2, 24, 13));
  });
});

describe('resolveShipWallClock against the 2027 table', () => {
  const resolve = (w: WallClock) => resolveShipWallClock(w, SHIP_ZONES_2027);

  it('uses the zone in force on an ordinary day', () => {
    const est = resolve(wc(2027, 2, 21, 14));
    expect(est.instant.toISOString()).toBe('2027-02-21T19:00:00.000Z');
    expect(est.timeZoneID).toBe(NY);
    const ast = resolve(wc(2027, 2, 24, 14));
    expect(ast.instant.toISOString()).toBe('2027-02-24T18:00:00.000Z');
    expect(ast.timeZoneID).toBe(PR);
  });

  it('uses the port zone before the first row', () => {
    const early = resolve(wc(2027, 2, 10, 9));
    expect(early.instant.toISOString()).toBe('2027-02-10T14:00:00.000Z');
    expect(early.timeZoneID).toBe(NY);
  });

  it('moves a wall clock in the skipped hour (02:00-02:59 Feb 23) forward an hour', () => {
    for (const minutes of [0, 1, 30, 59]) {
      const resolved = resolve(wc(2027, 2, 23, 2, minutes));
      expect(resolved.timeZoneID).toBe(PR);
      expect(resolved.wallClock).toEqual(wc(2027, 2, 23, 3, minutes));
      // 03:mm AST is 07:mm Z, the first minutes after the change.
      expect(resolved.instant.getTime()).toBe(Date.parse('2027-02-23T07:00:00Z') + minutes * 60000);
    }
  });

  it('keeps the hours either side of the skipped hour exactly', () => {
    expect(resolve(wc(2027, 2, 23, 1, 59)).instant.toISOString()).toBe('2027-02-23T06:59:00.000Z');
    expect(resolve(wc(2027, 2, 23, 1, 59)).timeZoneID).toBe(NY);
    expect(resolve(wc(2027, 2, 23, 3, 0)).instant.toISOString()).toBe('2027-02-23T07:00:00.000Z');
    expect(resolve(wc(2027, 2, 23, 3, 0)).timeZoneID).toBe(PR);
  });

  it('takes the first pass of the repeated hour (01:00-01:59 Feb 25)', () => {
    for (const minutes of [0, 1, 30, 59]) {
      const resolved = resolve(wc(2027, 2, 25, 1, minutes));
      expect(resolved.timeZoneID).toBe(PR);
      expect(resolved.wallClock).toEqual(wc(2027, 2, 25, 1, minutes));
      // 01:mm AST is 05:mm Z.
      expect(resolved.instant.getTime()).toBe(Date.parse('2027-02-25T05:00:00Z') + minutes * 60000);
    }
  });

  it('puts 02:00 Feb 25 after the repeated hour, on EST', () => {
    const resolved = resolve(wc(2027, 2, 25, 2, 0));
    expect(resolved.timeZoneID).toBe(NY);
    expect(resolved.instant.toISOString()).toBe('2027-02-25T07:00:00.000Z');
    expect(resolve(wc(2027, 2, 25, 0, 59)).timeZoneID).toBe(PR);
  });

  it('reads the second pass of the repeated hour back as the same wall clock in the zone the fez reports', () => {
    // A fez on the second pass has startTime 06:30Z and timeZoneID America/New_York; the wall clock is 01:30.
    expect(wallClockOfInstant('2027-02-25T06:30:00Z', NY)).toEqual(wc(2027, 2, 25, 1, 30));
    expect(wallClockOfInstant('2027-02-25T05:30:00Z', PR)).toEqual(wc(2027, 2, 25, 1, 30));
  });

  it('is the inverse of wallClockOfInstant for every quarter hour of the sailing outside the second pass of the repeated hour', () => {
    const start = Date.parse('2027-02-19T00:00:00Z');
    const end = Date.parse('2027-02-28T00:00:00Z');
    const secondPassStart = Date.parse('2027-02-25T06:00:00Z');
    const mismatches: number[] = [];
    let checked = 0;
    for (let ms = start; ms < end; ms += 15 * 60000) {
      const zone = tzAtTime(SHIP_ZONES_2027.records, NY, new Date(ms));
      const resolved = resolve(wallClockOfInstant(ms, zone));
      // The second pass resolves to the first pass an hour earlier, by policy; every other instant resolves to itself.
      const expected = ms >= secondPassStart && ms < secondPassStart + 3600000 ? ms - 3600000 : ms;
      if (resolved.instant.getTime() !== expected || (expected === ms && resolved.timeZoneID !== zone)) {
        mismatches.push(ms);
      }
      checked++;
    }
    expect(mismatches).toEqual([]);
    expect(checked).toBeGreaterThan(800);
  });
});

describe('resolveShipWallClock against the 2022 table', () => {
  const resolve = (w: WallClock) => resolveShipWallClock(w, SHIP_ZONES_2022);

  it('skips 02:00-02:59 on Mar 8 and repeats 01:00-01:59 on Mar 9', () => {
    // Sched's own "Set clocks forward one hour" item sits at 02:00 on Mar 8.
    expect(resolve(wc(2022, 3, 8, 2, 0)).wallClock).toEqual(wc(2022, 3, 8, 3, 0));
    expect(resolve(wc(2022, 3, 8, 2, 0)).instant.toISOString()).toBe('2022-03-08T07:00:00.000Z');
    expect(resolve(wc(2022, 3, 9, 1, 30)).instant.toISOString()).toBe('2022-03-09T05:30:00.000Z');
    expect(resolve(wc(2022, 3, 9, 1, 30)).timeZoneID).toBe(PR);
  });

  it('handles the port zone own DST gap (Mar 13 02:30 does not exist in New York)', () => {
    const resolved = resolve(wc(2022, 3, 13, 2, 30));
    expect(resolved.wallClock).toEqual(wc(2022, 3, 13, 3, 30));
    expect(resolved.instant.toISOString()).toBe('2022-03-13T07:30:00.000Z');
  });

  it('resolves the first moment of every row back to that moment, except where the row starts the repeated hour', () => {
    for (const row of SHIP_ZONES_2022.records!) {
      const at = Date.parse(row.activeDate);
      const resolved = resolve(wallClockOfInstant(at, row.timeZoneID)).instant.getTime();
      // The Mar 9 row (clocks go back 02:00 AST to 01:00 EST) starts on the second pass, which resolves to the first.
      expect(resolved).toBe(row.activeDate === '2022-03-09T06:00:00Z' ? at - 3600000 : at);
    }
  });
});

describe('picker bridge', () => {
  it.each(DEVICE_ZONES)('carries year, month and day through the device zone %s', zone => {
    withDeviceZone(zone, () => {
      for (const w of [
        wc(2027, 2, 20, 0),
        wc(2027, 2, 23, 2),
        wc(2027, 2, 25, 1, 30),
        wc(2027, 2, 27, 23, 59),
        wc(2022, 3, 13, 2),
      ]) {
        const date = wallClockToPickerDate(w);
        expect(pickerDateToWallClock(date, {hours: w.hours, minutes: w.minutes})).toEqual(w);
      }
    });
  });

  it('ignores the time of day on the picker date', () => {
    withDeviceZone('America/Chicago', () => {
      const date = new Date(2027, 1, 24, 23, 59, 59, 999);
      expect(pickerDateToWallClock(date, {hours: 9, minutes: 15})).toEqual(wc(2027, 2, 24, 9, 15));
    });
  });
});
