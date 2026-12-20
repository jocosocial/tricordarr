import {
  describeZoneTableAge,
  mayRefetchZoneTable,
  ZONE_TABLE_REFETCH_MIN_INTERVAL_MS,
  zoneTableDisagrees,
} from '#src/Libraries/Time/ZoneTable';

import {SHIP_ZONES_2027} from '#tests/fixtures/ShipTimeTables';

describe('zoneTableDisagrees', () => {
  it('agrees with a server that is in the zone the table says', () => {
    expect(zoneTableDisagrees(SHIP_ZONES_2027, 'America/New_York', '2027-02-21T20:00:00Z')).toBe(false);
    expect(zoneTableDisagrees(SHIP_ZONES_2027, 'America/Puerto_Rico', '2027-02-24T18:00:00Z')).toBe(false);
  });

  it('disagrees once an admin has edited the table the client still has the old copy of', () => {
    // The captain moved the change to Feb 24 07:00Z; on the 24th the server already says Eastern.
    expect(zoneTableDisagrees(SHIP_ZONES_2027, 'America/New_York', '2027-02-24T18:00:00Z')).toBe(true);
  });

  it('disagrees when the copy is missing and port time is standing in on an AST day', () => {
    expect(
      zoneTableDisagrees({portTimeZoneID: 'America/New_York'}, 'America/Puerto_Rico', '2027-02-24T18:00:00Z'),
    ).toBe(true);
  });

  it('says nothing when the server did not say', () => {
    expect(zoneTableDisagrees(SHIP_ZONES_2027, '', '2027-02-24T18:00:00Z')).toBe(false);
    expect(zoneTableDisagrees(SHIP_ZONES_2027, 'America/New_York', 'soon')).toBe(false);
  });
});

describe('mayRefetchZoneTable', () => {
  it('allows the first refetch and then waits, so a disagreement a new table does not fix is not a loop', () => {
    expect(mayRefetchZoneTable(undefined, 1000)).toBe(true);
    expect(mayRefetchZoneTable(1000, 1000 + ZONE_TABLE_REFETCH_MIN_INTERVAL_MS - 1)).toBe(false);
    expect(mayRefetchZoneTable(1000, 1000 + ZONE_TABLE_REFETCH_MIN_INTERVAL_MS)).toBe(true);
    // The clock moved back since the last attempt.
    expect(mayRefetchZoneTable(5000, 1000)).toBe(true);
  });
});

describe('describeZoneTableAge', () => {
  const now = Date.parse('2027-02-24T18:00:00Z');

  it('reads in the past, against the device clock', () => {
    expect(describeZoneTableAge(now - 5 * 60000, now)).toBe('5 minutes ago');
    expect(describeZoneTableAge(now - 3 * 3600000, now)).toBe('3 hours ago');
  });

  it('never reads as the future when the device clock was set back after the fetch', () => {
    expect(describeZoneTableAge(now + 59 * 60000, now)).toBe('just now');
    expect(describeZoneTableAge(now + 3600000, now)).toBe('just now');
    expect(describeZoneTableAge(now, now)).toBe('just now');
  });
});
