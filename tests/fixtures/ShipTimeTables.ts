import moment from 'moment-timezone';

import type {ShipZones} from '#src/Libraries/Time/ShipTime';

/**
 * Zone tables of past and coming sailings, for tests that need real transitions. The 2022 and 2027 rows are the
 * ones in Swiftarr's `Tests/TestData/TimeZoneChanges` (2022.txt, 2027.txt).
 */

/**
 * 2027 sailing (Feb 20 to 27). Port time EST, AST from Tue Feb 23 02:00 EST (a 23 hour day, 02:00 to 02:59 does not
 * exist) back to EST at Thu Feb 25 02:00 AST (a 25 hour day, 01:00 to 01:59 happens twice).
 */
export const SHIP_ZONES_2027: ShipZones = {
  portTimeZoneID: 'America/New_York',
  records: [
    {activeDate: '2027-02-20T07:00:00Z', timeZoneID: 'America/New_York'},
    {activeDate: '2027-02-23T07:00:00Z', timeZoneID: 'America/Puerto_Rico'},
    {activeDate: '2027-02-25T06:00:00Z', timeZoneID: 'America/New_York'},
  ],
};

/**
 * 2022 sailing (Mar 5 to 12). The same shape as 2027, then DST starts in the port zone on Mar 13.
 */
export const SHIP_ZONES_2022: ShipZones = {
  portTimeZoneID: 'America/New_York',
  records: [
    {activeDate: '2022-03-05T07:00:00Z', timeZoneID: 'America/New_York'},
    {activeDate: '2022-03-08T07:00:00Z', timeZoneID: 'America/Puerto_Rico'},
    {activeDate: '2022-03-09T06:00:00Z', timeZoneID: 'America/New_York'},
    {activeDate: '2022-03-13T07:00:00Z', timeZoneID: 'America/New_York'},
  ],
};

/**
 * The device zones the round trip tests run under. Chicago and Kolkata differ from the ship by whole and half
 * hours, Puerto_Rico is the ship's own AST, and UTC is what Jest pins.
 */
export const DEVICE_ZONES = [
  'UTC',
  'America/New_York',
  'America/Chicago',
  'America/Puerto_Rico',
  'America/Los_Angeles',
  'Asia/Kolkata',
];

/**
 * Runs `fn` with the process time zone set to `zone`, then puts it back. Needs the DeviceZoneEnvironment (a docblock
 * `@jest-environment <rootDir>/tests/environments/DeviceZoneEnvironment.js` on the test file), because a test's own
 * `process.env` is a copy. Asserts the zone really changed, so a test cannot pass by silently running in the wrong zone.
 */
export const withDeviceZone = <T>(zone: string, fn: () => T): T => {
  const setDeviceZone = (globalThis as unknown as {__setDeviceZone?: (zone: string) => void}).__setDeviceZone;
  if (!setDeviceZone) {
    throw new Error('withDeviceZone needs @jest-environment tests/environments/DeviceZoneEnvironment.js');
  }
  const previous = -new Date(2027, 1, 20, 12).getTimezoneOffset();
  const previousZone = DEVICE_ZONES.find(
    candidate => moment.tz.zone(candidate)?.utcOffset(Date.UTC(2027, 1, 20)) === -previous,
  );
  setDeviceZone(zone);
  try {
    const probe = new Date(2027, 1, 20, 12);
    expect(probe.getTimezoneOffset()).toBe(moment.tz.zone(zone)?.utcOffset(probe.getTime()));
    return fn();
  } finally {
    setDeviceZone(previousZone ?? 'UTC');
  }
};
