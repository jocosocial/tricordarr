/**
 * @jest-environment <rootDir>/tests/environments/DeviceZoneEnvironment.js
 */
import {
  getShipTodayPickerDate,
  instantToPickerValues,
  pickerDateToWallClock,
  pickerValuesToInstant,
  pickerValuesToWallClockString,
  type ShipZones,
} from '#src/Libraries/Time/ShipTime';

import {DEVICE_ZONES, SHIP_ZONES_2027, withDeviceZone} from '#tests/fixtures/ShipTimeTables';

const ast: ShipZones = {portTimeZoneID: 'America/Puerto_Rico'};

describe('pickerValuesToInstant', () => {
  it('reads the picked day and time as ship time, not device time', () => {
    const date = new Date(2026, 2, 21);
    expect(pickerValuesToInstant({date, time: {hours: 17, minutes: 0}}, ast).toISOString()).toBe(
      '2026-03-21T21:00:00.000Z',
    );
  });

  it('uses the zone the ship is in at the resulting moment', () => {
    const zones: ShipZones = {
      portTimeZoneID: 'America/Los_Angeles',
      records: [{activeDate: '2026-03-21T12:00:00.000Z', timeZoneID: 'America/Puerto_Rico'}],
    };
    const time = {hours: 17, minutes: 0};
    // Before the change the ship keeps Pacific time, after it Atlantic.
    expect(pickerValuesToInstant({date: new Date(2026, 2, 20), time}, zones).toISOString()).toBe(
      '2026-03-21T00:00:00.000Z',
    );
    expect(pickerValuesToInstant({date: new Date(2026, 2, 21), time}, zones).toISOString()).toBe(
      '2026-03-21T21:00:00.000Z',
    );
  });

  it('moves a reading skipped by a clock change to the next valid minute', () => {
    const newYork: ShipZones = {portTimeZoneID: 'America/New_York'};
    // 2:30 AM does not exist on 2026-03-08 in New York.
    const result = pickerValuesToInstant({date: new Date(2026, 2, 8), time: {hours: 2, minutes: 30}}, newYork);
    expect(result.toISOString()).toBe('2026-03-08T07:30:00.000Z');
  });
});

describe('instantToPickerValues', () => {
  it('splits a moment into its ship-time day and time of day', () => {
    const values = instantToPickerValues('2026-03-21T21:00:00.000Z', ast);
    expect([values?.date.getFullYear(), values?.date.getMonth(), values?.date.getDate()]).toEqual([2026, 2, 21]);
    expect(values?.time).toEqual({hours: 17, minutes: 0});
  });

  it('uses the ship-time day when it differs from the UTC day', () => {
    const values = instantToPickerValues('2026-03-22T02:30:00.000Z', ast);
    expect([values?.date.getFullYear(), values?.date.getMonth(), values?.date.getDate()]).toEqual([2026, 2, 21]);
    expect(values?.time).toEqual({hours: 22, minutes: 30});
  });

  it('round-trips through pickerValuesToInstant', () => {
    const iso = '2026-03-21T21:15:00.000Z';
    const values = instantToPickerValues(iso, ast);
    expect(values && pickerValuesToInstant(values, ast).toISOString()).toBe(iso);
  });

  it('is undefined without a usable instant', () => {
    expect(instantToPickerValues(undefined, ast)).toBeUndefined();
    expect(instantToPickerValues('nope', ast)).toBeUndefined();
  });
});

describe('picker values under any device zone', () => {
  it.each(DEVICE_ZONES)('round-trips an instant on the ship clocks, under %s', zone => {
    withDeviceZone(zone, () => {
      // 8:00 AM Wed Feb 24 AST.
      const returned = '2027-02-24T12:00:00.000Z';
      const values = instantToPickerValues(returned, SHIP_ZONES_2027);
      expect(values && pickerDateToWallClock(values.date, values.time)).toEqual({
        year: 2027,
        month: 2,
        day: 24,
        hours: 8,
        minutes: 0,
      });
      expect(values && pickerValuesToInstant(values, SHIP_ZONES_2027).toISOString()).toBe(returned);
    });
  });

  it.each(DEVICE_ZONES)('sends back the wall clock it showed, under %s', zone => {
    withDeviceZone(zone, () => {
      // 11:59 PM Wed Feb 24 AST, which the server returns as 03:59Z on the 25th.
      const values = instantToPickerValues('2027-02-25T03:59:00.000Z', SHIP_ZONES_2027);
      expect(values && pickerValuesToWallClockString(values)).toBe('2027-02-24T23:59:00');
    });
  });

  it('takes today from the ship calendar, whatever the device zone', () => {
    withDeviceZone('Asia/Kolkata', () => {
      // 20:00 EST on Sun Feb 21 is already Monday in Kolkata.
      const date = getShipTodayPickerDate(SHIP_ZONES_2027, new Date('2027-02-22T01:00:00Z'));
      expect(pickerValuesToWallClockString({date, time: {hours: 23, minutes: 59}})).toBe('2027-02-21T23:59:00');
    });
  });
});
