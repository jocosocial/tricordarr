/**
 * @jest-environment <rootDir>/tests/environments/DeviceZoneEnvironment.js
 */
import {
  areScheduleMarkersShown,
  getScheduleItemMarker,
  getScheduleListDay,
  getScheduleListTimeSeparatorID,
  getScheduleScrollIndex,
} from '#src/Libraries/Schedule';
import {getApparentNow} from '#src/Libraries/Time/ApparentNow';
import type {EventData} from '#src/Structs/ControllerStructs';

import {DEVICE_ZONES, SHIP_ZONES_2027, withDeviceZone} from '#tests/fixtures/ShipTimeTables';

const startDate = new Date('2027-02-20T05:00:00Z');
const endDate = new Date('2027-02-27T05:00:00Z');
const PR = 'America/Puerto_Rico';
const NY = 'America/New_York';

const item = (startTime: string, endTime: string, timeZoneID: string = PR) =>
  ({startTime, endTime, timeZoneID, eventID: startTime}) as unknown as EventData;
const marker = (it: EventData, now: string) => getScheduleItemMarker(it, new Date(now));

describe('getScheduleItemMarker', () => {
  // 2:00 PM to 3:00 PM on Wed Feb 24, an AST day (GMT-4): 18:00Z to 19:00Z.
  const event = item('2027-02-24T18:00:00.000Z', '2027-02-24T19:00:00.000Z');

  it('is soon from 30 minutes before the start, and now from the start to the end', () => {
    expect(marker(event, '2027-02-24T17:29:59Z')).toBeUndefined();
    expect(marker(event, '2027-02-24T17:30:00Z')).toBe('soon');
    expect(marker(event, '2027-02-24T17:59:59Z')).toBe('soon');
    expect(marker(event, '2027-02-24T18:00:00Z')).toBe('now');
    expect(marker(event, '2027-02-24T18:59:59Z')).toBe('now');
    expect(marker(event, '2027-02-24T19:00:00Z')).toBeUndefined();
  });

  it('does not depend on the zone the item is shown in', () => {
    const inEastern = item('2027-02-24T18:00:00.000Z', '2027-02-24T19:00:00.000Z', NY);
    expect(marker(inEastern, '2027-02-24T18:30:00Z')).toBe('now');
  });

  it('shows now for an item the day boundary or midnight splits', () => {
    // 01:30 to 04:00 on Thu Feb 25 EST is 06:30Z to 09:00Z, across the 3 AM boundary.
    const overnight = item('2027-02-25T06:30:00.000Z', '2027-02-25T09:00:00.000Z', NY);
    expect(marker(overnight, '2027-02-25T07:30:00Z')).toBe('now');
    expect(marker(overnight, '2027-02-25T08:30:00Z')).toBe('now');
    // 22:00 to 01:00 EST on Sun Feb 21 is 03:00Z to 06:00Z on the 22nd, across midnight.
    const lateShow = item('2027-02-22T03:00:00.000Z', '2027-02-22T06:00:00.000Z', NY);
    expect(marker(lateShow, '2027-02-22T05:30:00Z')).toBe('now');
  });

  it('is exact across the clocks going back (the second pass of the repeated hour)', () => {
    // 1:55 AM to 2:00 AM AST on the night the clocks go back lasts 5 minutes: 05:55Z to 06:00Z.
    const clocksBack = item('2027-02-25T05:55:00.000Z', '2027-02-25T06:00:00.000Z');
    expect(marker(clocksBack, '2027-02-25T05:59:59Z')).toBe('now');
    // 06:00Z is 1:00 AM EST: the ship's clocks read 1:00 again but the item is over.
    expect(marker(clocksBack, '2027-02-25T06:00:00Z')).toBeUndefined();
    expect(marker(clocksBack, '2027-02-25T06:30:00Z')).toBeUndefined();
    // An item on the second pass: 1:10 AM EST is 06:10Z.
    const secondPass = item('2027-02-25T06:10:00.000Z', '2027-02-25T06:40:00.000Z', NY);
    expect(marker(secondPass, '2027-02-25T05:20:00Z')).toBeUndefined();
    expect(marker(secondPass, '2027-02-25T06:20:00Z')).toBe('now');
  });

  it('is shown outside the cruise week only when asked for', () => {
    const shown = (now: string, showOutside: boolean) =>
      areScheduleMarkersShown(new Date(now), startDate, endDate, showOutside);
    expect(shown('2027-04-14T18:30:00Z', false)).toBe(false);
    expect(shown('2027-04-14T18:30:00Z', true)).toBe(true);
    expect(shown('2027-02-24T18:30:00Z', false)).toBe(true);
    expect(shown(endDate.toISOString(), false)).toBe(false);
  });

  it('ignores an item with no times', () => {
    expect(marker({eventID: 'x'} as unknown as EventData, '2027-02-24T18:30:00Z')).toBeUndefined();
  });
});

describe('getScheduleItemMarker with the apparent now off season', () => {
  const apparent = (now: string) =>
    getApparentNow({now: new Date(now), startDate, endDate, zones: SHIP_ZONES_2027, dayBoundaryHour: 3}).instant;

  it.each(DEVICE_ZONES)('maps a December Wednesday 2:30 PM ship time onto the AST Wednesday under %s', zone => {
    withDeviceZone(zone, () => {
      // Wed Dec 23 2026 2:30 PM EST is 19:30Z. Mapped: 2:30 PM on Wed Feb 24, which is AST: 18:30Z.
      const event = item('2027-02-24T18:00:00.000Z', '2027-02-24T19:00:00.000Z');
      expect(apparent('2026-12-23T19:30:00Z').toISOString()).toBe('2027-02-24T18:30:00.000Z');
      expect(getScheduleItemMarker(event, apparent('2026-12-23T19:30:00Z'))).toBe('now');
    });
  });
});

describe('getApparentNow', () => {
  const at = (now: string, cruiseDay?: number, dayBoundaryHour: number = 3) =>
    getApparentNow({now: new Date(now), startDate, endDate, zones: SHIP_ZONES_2027, dayBoundaryHour, cruiseDay});

  it('is the real instant during the sailing, including both odd hours', () => {
    for (const now of [
      '2027-02-21T20:00:00Z',
      '2027-02-23T07:30:00Z',
      '2027-02-25T05:30:00Z',
      '2027-02-25T06:30:00Z',
    ]) {
      expect(at(now).instant.toISOString()).toBe(new Date(now).toISOString());
    }
  });

  it('maps the same ship time of day onto the matching day outside the sailing', () => {
    // Fri Dec 25 2026 10:00 EST is Fri Feb 26 10:00 EST.
    expect(at('2026-12-25T15:00:00Z').instant.toISOString()).toBe('2027-02-26T15:00:00.000Z');
    // Tue Dec 22 2026 10:00 EST is Tue Feb 23 10:00 AST (14:00Z).
    expect(at('2026-12-22T15:00:00Z').instant.toISOString()).toBe('2027-02-23T14:00:00.000Z');
  });

  it('puts the small hours before the day boundary on the previous mapped day', () => {
    // Thu Dec 24 2026 01:30 EST is still Wednesday's cruise day with a 3 AM boundary: Thu Feb 25 01:30, first pass.
    const result = at('2026-12-24T06:30:00Z');
    expect(result.cruiseDay).toBe(5);
    expect(result.instant.toISOString()).toBe('2027-02-25T05:30:00.000Z');
  });

  it('places the current time of day on another day when asked', () => {
    // 2:30 PM now, viewing Tue Feb 23 (day 4): 2:30 PM AST that day.
    const result = at('2027-02-21T19:30:00Z', 4);
    expect(result.cruiseDay).toBe(4);
    expect(result.instant.toISOString()).toBe('2027-02-23T18:30:00.000Z');
  });
});

describe('getScheduleScrollIndex', () => {
  const list = [
    item('2027-02-24T14:00:00.000Z', '2027-02-24T14:30:00.000Z'),
    item('2027-02-24T15:00:00.000Z', '2027-02-24T15:30:00.000Z'),
    item('2027-02-24T15:00:00.000Z', '2027-02-24T16:00:00.000Z'),
    item('2027-02-24T18:00:00.000Z', '2027-02-24T19:00:00.000Z'),
    item('2027-02-24T19:00:00.000Z', '2027-02-24T20:00:00.000Z'),
  ];

  it('goes to the start of the block of the first upcoming item', () => {
    // Before everything: -1, which the scroll to now treats as the top of the list.
    expect(getScheduleScrollIndex(new Date('2027-02-24T13:00:00Z'), list)).toBe(-1);
    // 17:00Z: the next item is the 18:00Z one (index 3), so the list lands on the item just before it, whose time
    // separator is then in view.
    expect(getScheduleScrollIndex(new Date('2027-02-24T17:00:00Z'), list)).toBe(2);
  });

  it('goes to the last item when now is after all of them, and to 0 for an empty list', () => {
    expect(getScheduleScrollIndex(new Date('2027-02-24T23:00:00Z'), list)).toBe(4);
    expect(getScheduleScrollIndex(new Date('2027-02-24T23:00:00Z'), [])).toBe(0);
  });

  it('finds an early morning item of the next calendar day, which the old same-cruise-day check skipped', () => {
    const early = [
      item('2027-02-24T18:00:00.000Z', '2027-02-24T19:00:00.000Z'),
      item('2027-02-25T06:00:00.000Z', '2027-02-25T07:00:00.000Z', NY),
    ];
    // Now is the evening of day 5 on the ship's clocks; the 1 AM item of the next calendar day is still ahead.
    expect(getScheduleScrollIndex(new Date('2027-02-25T05:00:00Z'), early)).toBe(0);
  });
});

describe('getScheduleListTimeSeparatorID', () => {
  it('reads the item zone, not the device zone', () => {
    for (const zone of DEVICE_ZONES) {
      withDeviceZone(zone, () => {
        expect(getScheduleListTimeSeparatorID('2027-02-24T18:00:00.000Z', PR)).toBe('2027-02-24 14:00');
        expect(getScheduleListTimeSeparatorID('2027-02-24T18:00:00.000Z', NY)).toBe('2027-02-24 13:00');
      });
    }
  });

  it('tells the same clock time on different days apart', () => {
    expect(getScheduleListTimeSeparatorID('2027-02-22T19:00:00.000Z', NY)).not.toBe(
      getScheduleListTimeSeparatorID('2027-02-21T19:00:00.000Z', NY),
    );
  });

  it('tells the two passes of the repeated hour apart by their zone', () => {
    expect(getScheduleListTimeSeparatorID('2027-02-25T05:30:00.000Z', PR)).toBe('2027-02-25 01:30');
    expect(getScheduleListTimeSeparatorID('2027-02-25T06:30:00.000Z', NY)).toBe('2027-02-25 01:30');
  });
});

describe('getScheduleListDay', () => {
  it('reads the item zone, not the device zone', () => {
    for (const zone of DEVICE_ZONES) {
      withDeviceZone(zone, () => {
        // 1:00 AM EST on Saturday Feb 27 is Friday night; 3:00 AM AST on Tuesday Feb 23 is Tuesday.
        expect(getScheduleListDay('2027-02-27T06:00:00Z', NY, 3)).toEqual({
          key: '2027-02-26',
          label: 'Friday Feb 26th',
        });
        expect(getScheduleListDay('2027-02-23T07:00:00Z', PR, 3).key).toBe('2027-02-23');
      });
    }
  });
});
