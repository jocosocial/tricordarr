import {getTimeZone} from 'react-native-localize';

import {
  deviceOffsetDiffersFromServer,
  formatUtcOffset,
  getDeviceTimeZoneID,
  getDeviceUtcOffsetSeconds,
} from '#src/Libraries/Time/DeviceTime';

// The logger pulls in expo-file-system, which Jest does not transform.
jest.mock('#src/Libraries/Logger', () => ({
  createLogger: () => ({warn: jest.fn(), debug: jest.fn(), error: jest.fn()}),
}));

const setDeviceZone = (zoneID: string) => (getTimeZone as jest.Mock).mockReturnValue(zoneID);
// Wed Feb 24 2027, noon UTC: New York is on EST (-5), Detroit the same, Chicago -6, Kolkata +5:30.
const winter = new Date('2027-02-24T12:00:00Z');
const NEW_YORK_OFFSET = -5 * 3600;

afterEach(() => {
  (getTimeZone as jest.Mock).mockReset();
});

describe('getDeviceUtcOffsetSeconds', () => {
  it('is seconds east of UTC, from the zone the native side reports', () => {
    setDeviceZone('America/New_York');
    expect(getDeviceUtcOffsetSeconds(winter)).toBe(NEW_YORK_OFFSET);
    setDeviceZone('Asia/Kolkata');
    expect(getDeviceUtcOffsetSeconds(winter)).toBe(5.5 * 3600);
  });

  it('is the offset at the given instant, not now', () => {
    setDeviceZone('America/New_York');
    expect(getDeviceUtcOffsetSeconds(new Date('2027-07-01T12:00:00Z'))).toBe(-4 * 3600);
  });

  it('falls back to the JS engine for a zone it does not know', () => {
    setDeviceZone('Mars/Olympus_Mons');
    // Jest pins the process to UTC.
    expect(getDeviceUtcOffsetSeconds(winter)).toBe(0);
    setDeviceZone('');
    expect(getDeviceUtcOffsetSeconds(winter)).toBe(0);
  });

  it('falls back when the native side throws', () => {
    (getTimeZone as jest.Mock).mockImplementation(() => {
      throw new Error('no native module');
    });
    expect(getDeviceTimeZoneID()).toBe('');
    expect(getDeviceUtcOffsetSeconds(winter)).toBe(0);
  });
});

describe('deviceOffsetDiffersFromServer', () => {
  it('does not warn Detroit against New York', () => {
    setDeviceZone('America/Detroit');
    expect(deviceOffsetDiffersFromServer(NEW_YORK_OFFSET, winter)).toBe(false);
  });

  it('warns Chicago against New York', () => {
    setDeviceZone('America/Chicago');
    expect(deviceOffsetDiffersFromServer(NEW_YORK_OFFSET, winter)).toBe(true);
  });

  it('compares a half-hour offset exactly', () => {
    setDeviceZone('Asia/Kolkata');
    expect(deviceOffsetDiffersFromServer(5.5 * 3600, winter)).toBe(false);
    expect(deviceOffsetDiffersFromServer(5 * 3600, winter)).toBe(true);
  });

  it('warns Halifax only while its offset differs (AST all winter, EST ship)', () => {
    setDeviceZone('America/Halifax');
    expect(deviceOffsetDiffersFromServer(NEW_YORK_OFFSET, winter)).toBe(true);
    expect(deviceOffsetDiffersFromServer(-4 * 3600, winter)).toBe(false);
  });

  it('follows a zone change between two evaluations with nothing re-created', () => {
    (getTimeZone as jest.Mock).mockReturnValueOnce('America/Chicago').mockReturnValueOnce('America/New_York');
    expect(deviceOffsetDiffersFromServer(NEW_YORK_OFFSET, winter)).toBe(true);
    expect(deviceOffsetDiffersFromServer(NEW_YORK_OFFSET, winter)).toBe(false);
  });
});

describe('formatUtcOffset', () => {
  it('shows whole hours without minutes and half hours with them', () => {
    expect(formatUtcOffset(-5 * 3600)).toBe('UTC-5');
    expect(formatUtcOffset(5.5 * 3600)).toBe('UTC+5:30');
    expect(formatUtcOffset(-3.5 * 3600)).toBe('UTC-3:30');
    expect(formatUtcOffset(0)).toBe('UTC+0');
  });
});
