import {compareTimes} from '#src/Libraries/Time/TimeComparison';

// The logger pulls in expo-file-system, which Jest does not transform.
jest.mock('#src/Libraries/Logger', () => ({
  createLogger: () => ({warn: jest.fn(), debug: jest.fn(), error: jest.fn()}),
}));

const HOUR = 3600;
const MINUTE_MS = 60 * 1000;
// Tue Mar 9 2027, 2:07:24 PM in Puerto Rico (GMT-4) and 1:07:24 PM in New York (GMT-5).
const now = new Date('2027-03-09T18:07:24Z');

const compare = (overrides: Partial<Parameters<typeof compareTimes>[0]> = {}) =>
  compareTimes({
    deviceNow: now,
    deviceOffsetSeconds: -4 * HOUR,
    clockSkewMs: 0,
    getBoatTimeZoneID: () => 'America/Puerto_Rico',
    hasZoneTable: true,
    ...overrides,
  });

/** A device whose clock is off by some minutes (positive is ahead), read at the real instant `now`. */
const deviceClockOffBy = (minutes: number) => ({
  deviceNow: new Date(now.getTime() + minutes * MINUTE_MS),
  clockSkewMs: -minutes * MINUTE_MS,
});

describe('compareTimes', () => {
  it('reads both clocks', () => {
    const {boat, device} = compare({deviceOffsetSeconds: -5 * HOUR});
    expect(boat).toEqual({hours: 14, minutes: 7, seconds: 24, time: '2:07 PM', offset: 'GMT-4', date: 'Tue, Mar 9'});
    expect(device).toEqual({hours: 13, minutes: 7, seconds: 24, time: '1:07 PM', offset: 'GMT-5', date: 'Tue, Mar 9'});
  });

  it('matches when the offset and the clock are right', () => {
    expect(compare().status).toBe('match');
  });

  it('says which way a wrong zone is off', () => {
    const behind = compare({deviceOffsetSeconds: -5 * HOUR});
    expect(behind.status).toBe('mismatch');
    expect(behind.title).toBe('Your device is 1 hour behind the boat');
    expect(behind.message).toContain('different time zone');
    expect(compare({deviceOffsetSeconds: 5.5 * HOUR}).title).toBe(
      'Your device is 9 hours 30 minutes ahead of the boat',
    );
  });

  it('shows ship time on the boat clock when the device clock is wrong', () => {
    const {boat, device, status, title, message} = compare(deviceClockOffBy(-27));
    expect(boat.time).toBe('2:07 PM');
    expect(device.time).toBe('1:40 PM');
    expect(status).toBe('mismatch');
    expect(title).toBe('Your device is 27 minutes behind the boat');
    expect(message).toContain('clock is wrong');
  });

  it('leaves a clock that is only a little off alone, like the rest of the app', () => {
    const {boat, device, status} = compare(deviceClockOffBy(-3));
    expect(status).toBe('match');
    expect(boat.time).toBe(device.time);
  });

  it('reports a wrong zone and a wrong clock that cancel out', () => {
    const {boat, device, status, title, message} = compare({...deviceClockOffBy(60), deviceOffsetSeconds: -5 * HOUR});
    expect(device.time).toBe(boat.time);
    expect(status).toBe('mismatch');
    expect(title).toBe('Your device needs fixing');
    expect(message).toContain('both wrong');
  });

  it('looks up the ship zone at the corrected instant, not the device one', () => {
    const getBoatTimeZoneID = jest.fn(() => 'America/Puerto_Rico');
    compare({...deviceClockOffBy(-120), getBoatTimeZoneID});
    expect(getBoatTimeZoneID).toHaveBeenCalledWith(now);
  });

  it('shows each clock its own date across midnight', () => {
    const {boat, device} = compare({deviceNow: new Date('2027-03-10T04:30:00Z'), deviceOffsetSeconds: -5 * HOUR});
    expect(boat.date).toBe('Wed, Mar 10');
    expect(device.date).toBe('Tue, Mar 9');
  });

  it('claims nothing before the server has been reached', () => {
    expect(compare({clockSkewMs: undefined}).status).toBe('unchecked');
    expect(compare({hasZoneTable: false, deviceOffsetSeconds: -5 * HOUR}).status).toBe('unchecked');
  });

  it('still reports a wrong zone offline, from the saved zone table', () => {
    expect(compare({clockSkewMs: undefined, deviceOffsetSeconds: -5 * HOUR}).status).toBe('mismatch');
  });
});
