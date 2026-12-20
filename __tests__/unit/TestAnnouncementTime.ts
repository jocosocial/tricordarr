/**
 * @jest-environment <rootDir>/tests/environments/DeviceZoneEnvironment.js
 */
import {
  getDisplayUntilContent,
  getDisplayUntilFormValues,
  getShipDateTimeFormValues,
  getShipInstantISO,
  isDisplayUntilInTheFuture,
} from '#src/Libraries/Admin/AdminDateTime';
import {pickerDateToWallClock, wallClockToPickerDate} from '#src/Libraries/Time/ShipTime';

import {DEVICE_ZONES, SHIP_ZONES_2027, withDeviceZone} from '#tests/fixtures/ShipTimeTables';

describe('announcement display until', () => {
  it.each(DEVICE_ZONES)('is unchanged by an edit that saves it as shown, under %s (C4)', zone => {
    withDeviceZone(zone, () => {
      // Expires 11:59 PM Wed Feb 24 AST, which the server returns as 03:59Z on the 25th.
      const returned = '2027-02-25T03:59:00.000Z';
      const form = getDisplayUntilFormValues(returned, SHIP_ZONES_2027, new Date(0));
      expect(pickerDateToWallClock(form.displayUntilDate, form.displayUntilTime)).toEqual({
        year: 2027,
        month: 2,
        day: 24,
        hours: 23,
        minutes: 59,
      });
      expect(getDisplayUntilContent(form)).toBe('2027-02-24T23:59:00');
    });
  });

  it('defaults to 23:59 on the ship calendar day now, whatever the device zone', () => {
    withDeviceZone('Asia/Kolkata', () => {
      // 20:00 EST on Sun Feb 21 is already Monday in Kolkata.
      const form = getDisplayUntilFormValues(undefined, SHIP_ZONES_2027, new Date('2027-02-22T01:00:00Z'));
      expect(getDisplayUntilContent(form)).toBe('2027-02-21T23:59:00');
    });
  });

  it('checks the future against the ship clocks', () => {
    const date = wallClockToPickerDate({year: 2027, month: 2, day: 24});
    // 10:00 PM AST is 02:00Z on the 25th.
    expect(
      isDisplayUntilInTheFuture(date, {hours: 22, minutes: 0}, SHIP_ZONES_2027, new Date('2027-02-25T01:59:00Z')),
    ).toBe(true);
    expect(
      isDisplayUntilInTheFuture(date, {hours: 22, minutes: 0}, SHIP_ZONES_2027, new Date('2027-02-25T02:01:00Z')),
    ).toBe(false);
  });
});

describe('ship date and time fields for a real instant', () => {
  it.each(DEVICE_ZONES)('round-trips a hunt unlock time on the ship clocks, under %s', zone => {
    withDeviceZone(zone, () => {
      // 8:00 AM Wed Feb 24 AST.
      const returned = '2027-02-24T12:00:00.000Z';
      const form = getShipDateTimeFormValues(returned, SHIP_ZONES_2027);
      expect(form?.time).toEqual({hours: 8, minutes: 0});
      expect(pickerDateToWallClock(form!.date, form!.time)).toMatchObject({year: 2027, month: 2, day: 24});
      expect(getShipInstantISO(form!, SHIP_ZONES_2027)).toBe(returned);
    });
  });

  it('is undefined without a usable instant', () => {
    expect(getShipDateTimeFormValues(undefined, SHIP_ZONES_2027)).toBeUndefined();
    expect(getShipDateTimeFormValues('nope', SHIP_ZONES_2027)).toBeUndefined();
  });
});
