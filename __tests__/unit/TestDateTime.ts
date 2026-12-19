import {TimeZoneLabelMode} from '#src/Enums/TimeZoneLabelMode';
import {calcCruiseDayTime, getDayBoundaryHour, getDurationString, getTimeZoneLabel} from '#src/Libraries/DateTime';

describe('calcCruiseDayTime', () => {
  // Cruise starts Sunday 2025-03-02 00:00 EST. 2025 US DST begins Sunday Mar 9, the end date.
  const portTimeZoneID = 'America/New_York';
  const cruiseStartDate = new Date('2025-03-02T05:00:00.000Z');
  const cruiseEndDate = new Date('2025-03-09T05:00:00.000Z');
  const boundary3 = {dayBoundaryHour: 3, portTimeZoneID};
  const boundary0 = {dayBoundaryHour: 0, portTimeZoneID};
  const ny = () => 'America/New_York';
  // The ship moves to Puerto Rico (AST, UTC-4) at the start of Mar 5 EST.
  const shipChange = new Date('2025-03-05T05:00:00.000Z');
  const switching = (date: Date) => (date >= shipChange ? 'America/Puerto_Rico' : 'America/New_York');
  const calc = (iso: string, tzFn: ((d: Date) => string) | undefined = ny, options = boundary3) =>
    calcCruiseDayTime(new Date(iso), cruiseStartDate, cruiseEndDate, tzFn, options);

  it('embarkation 00:00-03:00 is still the previous day (day 7)', () => {
    expect(calc('2025-03-02T05:00:00.000Z')).toEqual({cruiseDay: 7, dayMinutes: 1260});
    expect(calc('2025-03-02T06:00:00.000Z')).toEqual({cruiseDay: 7, dayMinutes: 1320});
    expect(calc('2025-03-02T07:59:00.000Z')).toEqual({cruiseDay: 7, dayMinutes: 1439});
  });

  it('rolls to day 1 at 3AM on embarkation day', () => {
    expect(calc('2025-03-02T08:00:00.000Z')).toEqual({cruiseDay: 1, dayMinutes: 0});
    expect(calc('2025-03-02T17:00:00.000Z')).toEqual({cruiseDay: 1, dayMinutes: 540});
  });

  it('rolls over at 3AM between sailing days', () => {
    expect(calc('2025-03-04T07:59:00.000Z')).toEqual({cruiseDay: 2, dayMinutes: 1439});
    expect(calc('2025-03-04T08:00:00.000Z')).toEqual({cruiseDay: 3, dayMinutes: 0});
    expect(calc('2025-03-04T11:00:00.000Z')).toEqual({cruiseDay: 3, dayMinutes: 180});
  });

  it('falls back to the port zone, not the device zone, when no tz function is given', () => {
    expect(calc('2025-03-04T08:00:00.000Z', undefined)).toEqual({cruiseDay: 3, dayMinutes: 0});
    expect(calc('2025-03-04T07:59:00.000Z', undefined)).toEqual({cruiseDay: 2, dayMinutes: 1439});
  });

  it('follows a mid-cruise zone change to Puerto Rico', () => {
    // 3AM AST on Mar 5 is 07:00Z.
    expect(calc('2025-03-05T06:59:00.000Z', switching)).toEqual({cruiseDay: 3, dayMinutes: 1439});
    expect(calc('2025-03-05T07:00:00.000Z', switching)).toEqual({cruiseDay: 4, dayMinutes: 0});
    // 12:00 AST on day 4.
    expect(calc('2025-03-05T16:00:00.000Z', switching)).toEqual({cruiseDay: 4, dayMinutes: 540});
  });

  it('shifts by wall clock across the Mar 9 DST start', () => {
    // 01:59 EST on Mar 9 is 22:59 on the shifted Mar 8, the last cruise day.
    expect(calc('2025-03-09T06:59:00.000Z')).toEqual({cruiseDay: 7, dayMinutes: 1379});
    // 07:00Z is 03:00 EDT (02:00 EST does not exist). A fixed 3-hour subtraction would land at
    // 23:00 EST on Mar 8 (day 7); the wall-clock shift lands at 00:00 on Mar 9 (outside the cruise, Sunday = day 1).
    expect(calc('2025-03-09T07:00:00.000Z')).toEqual({cruiseDay: 1, dayMinutes: 0});
    // 10:00 EDT, in a 23-hour local day.
    expect(calc('2025-03-09T14:00:00.000Z')).toEqual({cruiseDay: 1, dayMinutes: 420});
  });

  it('maps instants after the end onto the cruise week by weekday', () => {
    // Mon Mar 10 12:00 EDT is the day after the Sunday start, so day 2.
    expect(calc('2025-03-10T16:00:00.000Z')).toEqual({cruiseDay: 2, dayMinutes: 540});
    expect(calc('2025-03-15T16:00:00.000Z')).toEqual({cruiseDay: 7, dayMinutes: 540});
  });

  it.each([
    ['2024-11-03T17:00:00.000Z', 1], // Sunday
    ['2024-11-04T17:00:00.000Z', 2], // Monday
    ['2024-11-09T17:00:00.000Z', 7], // Saturday
    ['2025-07-04T16:00:00.000Z', 6], // Friday
    ['2026-12-05T17:00:00.000Z', 7], // Saturday
    ['2027-01-03T17:00:00.000Z', 1], // Sunday
  ])('off-season %s is virtual cruise day %i', (iso, expectedDay) => {
    expect(calc(iso).cruiseDay).toBe(expectedDay);
  });

  it('flips the off-season day at 3AM too', () => {
    // 2025-07-06 is a Sunday. 02:59 EDT is still Saturday; 03:00 is Sunday.
    expect(calc('2025-07-06T06:59:00.000Z')).toEqual({cruiseDay: 7, dayMinutes: 1439});
    expect(calc('2025-07-06T07:00:00.000Z')).toEqual({cruiseDay: 1, dayMinutes: 0});
  });

  it('boundary 0: midnight to midnight', () => {
    expect(calc('2025-03-02T05:00:00.000Z', ny, boundary0)).toEqual({cruiseDay: 1, dayMinutes: 0});
    expect(calc('2025-03-03T04:59:00.000Z', ny, boundary0)).toEqual({cruiseDay: 1, dayMinutes: 1439});
    expect(calc('2025-03-03T05:00:00.000Z', ny, boundary0)).toEqual({cruiseDay: 2, dayMinutes: 0});
    expect(calc('2025-03-02T04:59:00.000Z', ny, boundary0).cruiseDay).toBe(7);
  });
});

describe('calcCruiseDayTime with another boundary hour', () => {
  const portTimeZoneID = 'America/New_York';
  const cruiseStartDate = new Date('2025-03-02T05:00:00.000Z');
  const cruiseEndDate = new Date('2025-03-09T05:00:00.000Z');
  const ny = () => 'America/New_York';

  it('flips at the hour the server gives', () => {
    const calc = (iso: string, dayBoundaryHour: number) =>
      calcCruiseDayTime(new Date(iso), cruiseStartDate, cruiseEndDate, ny, {dayBoundaryHour, portTimeZoneID});
    // 5 AM EST on Mar 3 is 10:00Z. With a 6 AM boundary it is still day 1; with 5 it has flipped.
    expect(calc('2025-03-03T10:59:00.000Z', 6)).toEqual({cruiseDay: 1, dayMinutes: 1439});
    expect(calc('2025-03-03T11:00:00.000Z', 6)).toEqual({cruiseDay: 2, dayMinutes: 0});
    expect(calc('2025-03-03T10:00:00.000Z', 5)).toEqual({cruiseDay: 2, dayMinutes: 0});
  });
});

describe('getDayBoundaryHour', () => {
  it('uses the hour the server sent', () => {
    expect(getDayBoundaryHour(0)).toBe(0);
    expect(getDayBoundaryHour(3)).toBe(3);
    expect(getDayBoundaryHour(23)).toBe(23);
  });

  it('falls back to 3 when the server does not send it or sends nonsense', () => {
    expect(getDayBoundaryHour(undefined)).toBe(3);
    expect(getDayBoundaryHour(null)).toBe(3);
    expect(getDayBoundaryHour(24)).toBe(3);
    expect(getDayBoundaryHour(-1)).toBe(3);
    expect(getDayBoundaryHour(2.5)).toBe(3);
    expect(getDayBoundaryHour(NaN)).toBe(3);
  });
});

describe('getTimeZoneLabel', () => {
  const winterNy = '2025-01-15T17:00:00.000Z';
  const summerNy = '2025-07-15T16:00:00.000Z';
  const kolkataNoon = '2025-06-15T06:30:00.000Z';
  const utcNoon = '2025-06-15T12:00:00.000Z';

  it('formats whole-hour offsets without minutes', () => {
    expect(getTimeZoneLabel('America/New_York', winterNy, TimeZoneLabelMode.offset)).toEqual('GMT-5');
    expect(getTimeZoneLabel('UTC', utcNoon, TimeZoneLabelMode.offset)).toEqual('GMT+0');
  });

  it('includes minutes for fractional offsets', () => {
    expect(getTimeZoneLabel('Asia/Kolkata', kolkataNoon, TimeZoneLabelMode.offset)).toEqual('GMT+5:30');
  });

  it('returns localized abbreviations at the event instant', () => {
    expect(getTimeZoneLabel('America/New_York', winterNy, TimeZoneLabelMode.abbreviation)).toEqual('EST');
    expect(getTimeZoneLabel('America/New_York', summerNy, TimeZoneLabelMode.abbreviation)).toEqual('EDT');
  });

  it('returns an empty string when hidden', () => {
    expect(getTimeZoneLabel('America/New_York', winterNy, TimeZoneLabelMode.hidden)).toEqual('');
  });

  it('uses the event instant for DST, not the current time', () => {
    expect(getTimeZoneLabel('America/New_York', winterNy, TimeZoneLabelMode.offset)).toEqual('GMT-5');
    expect(getTimeZoneLabel('America/New_York', summerNy, TimeZoneLabelMode.offset)).toEqual('GMT-4');
  });
});

describe('getDurationString', () => {
  const start = '2025-01-15T17:00:00.000Z';
  const end = '2025-01-15T18:00:00.000Z';
  const timeZoneID = 'America/New_York';

  it('appends a GMT offset by default', () => {
    expect(getDurationString(start, end, timeZoneID)).toEqual('12:00 PM - 01:00 PM GMT-5');
  });

  it('appends an abbreviation when requested', () => {
    expect(getDurationString(start, end, timeZoneID, false, TimeZoneLabelMode.abbreviation)).toEqual(
      '12:00 PM - 01:00 PM EST',
    );
  });

  it('omits the timezone label when hidden', () => {
    expect(getDurationString(start, end, timeZoneID, false, TimeZoneLabelMode.hidden)).toEqual('12:00 PM - 01:00 PM');
  });
});
