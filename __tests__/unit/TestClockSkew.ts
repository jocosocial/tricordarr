import {
  CLOCK_SKEW_THRESHOLD_MS,
  createClockSkewStore,
  describeClockSkew,
  getClockWarningMessage,
  isClockSkewed,
  isFreshMeasurement,
  measureClockSkewMs,
  shouldShowClockWarning,
} from '#src/Libraries/Time/ClockSkew';

const HOUR = 3600000;

describe('measureClockSkewMs', () => {
  it('is server time minus the device time the response arrived, positive when the device is behind', () => {
    expect(measureClockSkewMs('2027-02-24T18:00:00Z', Date.parse('2027-02-24T17:00:00Z'))).toBe(HOUR);
    expect(measureClockSkewMs('2027-02-24T18:00:00Z', Date.parse('2027-02-24T19:00:00Z'))).toBe(-HOUR);
    expect(measureClockSkewMs('2027-02-24T18:00:00Z', Date.parse('2027-02-24T18:00:00Z'))).toBe(0);
  });

  it('pairs a restored response with its own receive time, not with now', () => {
    // Received yesterday on a correct clock: the skew is the same whenever it is read.
    const receivedAt = Date.parse('2027-02-23T12:00:05Z');
    expect(measureClockSkewMs('2027-02-23T12:00:00Z', receivedAt)).toBe(-5000);
  });

  it('is undefined for text that is not a time', () => {
    expect(measureClockSkewMs('later', 0)).toBeUndefined();
  });
});

describe('isClockSkewed', () => {
  it('ignores a minute or two and acts on a zone-sized error', () => {
    expect(isClockSkewed(undefined)).toBe(false);
    expect(isClockSkewed(2 * 60000)).toBe(false);
    expect(isClockSkewed(CLOCK_SKEW_THRESHOLD_MS)).toBe(false);
    expect(isClockSkewed(CLOCK_SKEW_THRESHOLD_MS + 1)).toBe(true);
    expect(isClockSkewed(-HOUR)).toBe(true);
    expect(isClockSkewed(30 * 60000)).toBe(true);
  });
});

describe('isFreshMeasurement', () => {
  it('accepts a response that just arrived and refuses a restored or pre-change one', () => {
    expect(isFreshMeasurement(1_000_000, 1_010_000)).toBe(true);
    expect(isFreshMeasurement(1_000_000, 1_000_000 + 10 * 60000)).toBe(false);
    // The clock was moved back an hour after the response arrived.
    expect(isFreshMeasurement(1_000_000 + HOUR, 1_000_000)).toBe(false);
    expect(isFreshMeasurement(0, 1000)).toBe(false);
  });
});

describe('createClockSkewStore', () => {
  it('uses the device clock until a skew above the threshold is measured', () => {
    let device = Date.parse('2027-02-24T17:00:00Z');
    const store = createClockSkewStore(() => device);
    expect(store.getCorrectedNow().toISOString()).toBe('2027-02-24T17:00:00.000Z');
    store.setSkewMs(60000);
    expect(store.getCorrectedNow().toISOString()).toBe('2027-02-24T17:00:00.000Z');
    store.setSkewMs(HOUR);
    expect(store.getCorrectedNow().toISOString()).toBe('2027-02-24T18:00:00.000Z');
    // It follows the device clock as it ticks.
    device += 5 * 60000;
    expect(store.getCorrectedNow().toISOString()).toBe('2027-02-24T18:05:00.000Z');
    store.setSkewMs(undefined);
    expect(store.getCorrectedNow().toISOString()).toBe('2027-02-24T17:05:00.000Z');
  });

  it('corrects a clock that is ahead', () => {
    const store = createClockSkewStore(() => Date.parse('2027-02-24T19:00:00Z'));
    store.setSkewMs(-HOUR);
    expect(store.getCorrectedNow().toISOString()).toBe('2027-02-24T18:00:00.000Z');
  });

  it('tells listeners about a real change, and not about network jitter', () => {
    const store = createClockSkewStore(() => 0);
    const listener = jest.fn();
    const unsubscribe = store.subscribe(listener);
    store.setSkewMs(HOUR);
    store.setSkewMs(HOUR + 300);
    store.setSkewMs(HOUR - 1500);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(store.getSkewMs()).toBe(HOUR);
    store.setSkewMs(2 * HOUR);
    expect(listener).toHaveBeenCalledTimes(2);
    unsubscribe();
    store.setSkewMs(0);
    expect(listener).toHaveBeenCalledTimes(2);
  });
});

describe('the clock warning', () => {
  it('says how far off, which way, that ship time is shown anyway, and what to fix', () => {
    expect(getClockWarningMessage(HOUR)).toBe(
      'Your device clock is about 1 hour behind the server. Twitarr is showing ship time anyway. Fix Date & Time in your device settings.',
    );
    expect(getClockWarningMessage(-3.5 * HOUR)).toBe(
      'Your device clock is about 3 hours 30 minutes ahead of the server. Twitarr is showing ship time anyway. Fix Date & Time in your device settings.',
    );
    expect(describeClockSkew(12 * 60000)).toBe('about 12 minutes');
  });

  const base = {preRegistrationMode: false, silenceTimezoneWarnings: false, now: 1000};

  it('shows only for a skew above the threshold', () => {
    expect(shouldShowClockWarning({...base, clockSkewMs: HOUR})).toBe(true);
    expect(shouldShowClockWarning({...base, clockSkewMs: 60000})).toBe(false);
    expect(shouldShowClockWarning({...base, clockSkewMs: undefined})).toBe(false);
  });

  it('follows the same silence, snooze and pre-registration rules as the zone warning', () => {
    expect(shouldShowClockWarning({...base, clockSkewMs: HOUR, silenceTimezoneWarnings: true})).toBe(false);
    expect(shouldShowClockWarning({...base, clockSkewMs: HOUR, snoozeUntil: 2000})).toBe(false);
    expect(shouldShowClockWarning({...base, clockSkewMs: HOUR, snoozeUntil: 1000})).toBe(true);
    expect(shouldShowClockWarning({...base, clockSkewMs: HOUR, preRegistrationMode: true})).toBe(false);
  });
});
