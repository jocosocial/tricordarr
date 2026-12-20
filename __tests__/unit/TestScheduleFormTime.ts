/**
 * @jest-environment <rootDir>/tests/environments/DeviceZoneEnvironment.js
 */
import moment from 'moment-timezone';

import {
  getContentTimesFromForm,
  getDefaultFormTimes,
  getEditTimeZoneID,
  getFormTimesFromSchedule,
  getShipTimeLabel,
  getShipTimeNotice,
  resolveScheduleTimes,
} from '#src/Libraries/Time/ScheduleFormTime';
import {
  formatWallClock,
  pickerDateToWallClock,
  type ShipZones,
  tzAtTime,
  wallClockOfInstant,
  wallClockToPickerDate,
} from '#src/Libraries/Time/ShipTime';

import {DEVICE_ZONES, SHIP_ZONES_2022, SHIP_ZONES_2027, withDeviceZone} from '#tests/fixtures/ShipTimeTables';

const NY = 'America/New_York';
const PR = 'America/Puerto_Rico';
const DURATIONS = [30, 90, 180, 600];

/**
 * An item the way the server returns it: a real start, a real end one length later, and the zone in force at the start.
 */
const serverItem = (startMs: number, durationMinutes: number, zones: ShipZones) => ({
  startTime: new Date(startMs).toISOString(),
  endTime: new Date(startMs + durationMinutes * 60000).toISOString(),
  timeZoneID: tzAtTime(zones.records, zones.portTimeZoneID, new Date(startMs)),
});

/**
 * Every 30 minutes from a day before the first change to a day after the last, which is every wall clock of both tables
 * including the two odd hours, the second pass of the repeated hour, and the table's own DST start in 2022.
 */
const corpus = (zones: ShipZones): number[] => {
  const times = (zones.records ?? []).map(record => Date.parse(record.activeDate));
  const out: number[] = [];
  for (let ms = Math.min(...times) - 24 * 3600000; ms <= Math.max(...times) + 24 * 3600000; ms += 30 * 60000) {
    out.push(ms);
  }
  return out;
};

describe('fez -> form values -> content', () => {
  it.each(DEVICE_ZONES)(
    'returns exactly wall(startTime, timeZoneID) and the same length under device zone %s',
    zone => {
      withDeviceZone(zone, () => {
        let checked = 0;
        for (const zones of [SHIP_ZONES_2027, SHIP_ZONES_2022]) {
          for (const startMs of corpus(zones)) {
            for (const duration of DURATIONS) {
              const fez = serverItem(startMs, duration, zones);
              const form = getFormTimesFromSchedule(fez, zones, new Date(0));
              const content = getContentTimesFromForm(form, zones);
              const shown = wallClockOfInstant(startMs, fez.timeZoneID);
              expect(content.startTime).toBe(formatWallClock(shown));
              // The server reads both wall clocks in the zone the item starts in and takes the difference as the length.
              const serverLength =
                moment.tz(content.endTime, fez.timeZoneID).valueOf() -
                moment.tz(content.startTime, fez.timeZoneID).valueOf();
              expect(serverLength).toBe(duration * 60000);
              expect(form.duration).toBe(String(duration));
              checked++;
            }
          }
        }
        expect(checked).toBeGreaterThan(3000);
      });
    },
  );

  it('keeps the second pass of the repeated hour on that pass when the zone is sent back', () => {
    // 06:30Z on Feb 25 is 01:30 EST, the second time the clocks read 01:30.
    const second = serverItem(Date.parse('2027-02-25T06:30:00Z'), 30, SHIP_ZONES_2027);
    expect(second.timeZoneID).toBe(NY);
    const content = getContentTimesFromForm(
      getFormTimesFromSchedule(second, SHIP_ZONES_2027, new Date(0)),
      SHIP_ZONES_2027,
    );
    expect(content.startTime).toBe('2027-02-25T01:30:00');
    // The server reads the start in the zone it is sent with: that zone's 01:30 is the second pass.
    expect(moment.tz(content.startTime, second.timeZoneID).toISOString()).toBe(second.startTime);
    // The first pass is 01:30 AST, and its zone says so.
    const first = serverItem(Date.parse('2027-02-25T05:30:00Z'), 30, SHIP_ZONES_2027);
    expect(first.timeZoneID).toBe(PR);
    expect(moment.tz(content.startTime, first.timeZoneID).toISOString()).toBe(first.startTime);
  });

  it('is not moved by an item that spans the clocks going forward or back', () => {
    // 11:30 PM Mon Feb 22 EST for three hours ends 3:30 AM on the clocks it started on, which read 4:30 AM AST.
    const forward = serverItem(Date.parse('2027-02-23T04:30:00Z'), 180, SHIP_ZONES_2027);
    const forwardForm = getFormTimesFromSchedule(forward, SHIP_ZONES_2027, new Date(0));
    expect(getContentTimesFromForm(forwardForm, SHIP_ZONES_2027)).toEqual({
      startTime: '2027-02-22T23:30:00',
      endTime: '2027-02-23T02:30:00',
    });
    expect(forwardForm.duration).toBe('180');
  });

  it('reads a wall clock from an unsent request and an instant from the server', () => {
    const wall = getFormTimesFromSchedule(
      {startTime: '2027-02-24T14:00:00', endTime: '2027-02-24T15:30:00'},
      SHIP_ZONES_2027,
      new Date(0),
    );
    expect(pickerDateToWallClock(wall.startDate, wall.startTime)).toMatchObject({month: 2, day: 24, hours: 14});
    expect(wall.duration).toBe('90');
    const instant = getFormTimesFromSchedule(
      {startTime: '2027-02-24T18:00:00.000Z', endTime: '2027-02-24T19:30:00.000Z'},
      SHIP_ZONES_2027,
      new Date(0),
    );
    expect(instant.startTime).toEqual({hours: 14, minutes: 0});
    expect(instant.duration).toBe('90');
  });
});

describe('an item that spans the port zone own daylight saving change', () => {
  it('keeps its length when sent as wall clocks (the 2022 table, DST on Sun Mar 13)', () => {
    // 00:00 EST Mar 13 for ten hours really ends 11:00 EDT: the zone itself skips 02:00-02:59.
    const form = {
      startDate: wallClockToPickerDate({year: 2022, month: 3, day: 13}),
      startTime: {hours: 0, minutes: 0},
      duration: '600',
    };
    const content = getContentTimesFromForm(form, SHIP_ZONES_2022);
    expect(content).toEqual({startTime: '2022-03-13T00:00:00', endTime: '2022-03-13T11:00:00'});
    expect(moment.tz(content.endTime, NY).valueOf() - moment.tz(content.startTime, NY).valueOf()).toBe(600 * 60000);
  });
});

describe('getShipTimeNotice', () => {
  const at = (day: number, hours: number, minutes: number) => ({
    startDate: wallClockToPickerDate({year: 2027, month: 2, day}),
    startTime: {hours, minutes},
  });
  const before = new Date('2027-02-21T12:00:00Z');

  it('says nothing for an ordinary time, on either side of a change', () => {
    expect(getShipTimeNotice(at(23, 1, 59), SHIP_ZONES_2027, before)).toBeUndefined();
    expect(getShipTimeNotice(at(23, 3, 0), SHIP_ZONES_2027, before)).toBeUndefined();
    expect(getShipTimeNotice(at(25, 0, 59), SHIP_ZONES_2027, before)).toBeUndefined();
    expect(getShipTimeNotice(at(25, 2, 0), SHIP_ZONES_2027, before)).toBeUndefined();
  });

  it('says where a skipped time will land', () => {
    expect(getShipTimeNotice(at(23, 2, 30), SHIP_ZONES_2027, before)).toBe(
      "The ship's clocks go forward that night, so 02:30 AM doesn't happen. This will be saved as 03:30 AM (GMT-4).",
    );
  });

  it('says which pass a repeated time will be: the first, or the second once the first has begun', () => {
    expect(getShipTimeNotice(at(25, 1, 30), SHIP_ZONES_2027, before)).toBe(
      "The ship's clocks go back that night, so 01:30 AM happens twice. This will be the first one (GMT-4).",
    );
    // 05:40Z is 1:40 AM AST, after the first 1:30 has begun.
    expect(getShipTimeNotice(at(25, 1, 30), SHIP_ZONES_2027, new Date('2027-02-25T05:40:00Z'))).toBe(
      "The ship's clocks go back that night, so 01:30 AM happens twice. This will be the second one (GMT-5).",
    );
  });

  it('names the pass an untouched item is already on', () => {
    const original = {...at(25, 1, 30), timeZoneID: NY};
    expect(getShipTimeNotice(at(25, 1, 30), SHIP_ZONES_2027, before, original)).toContain('the second one (GMT-5)');
  });
});

describe('getDefaultFormTimes', () => {
  const cruiseStartDate = new Date('2027-02-20T05:00:00Z');
  const base = {zones: SHIP_ZONES_2027, cruiseStartDate, cruiseLength: 8};

  it.each(DEVICE_ZONES)('uses the ship calendar day and hour, whatever the device zone (%s)', zone => {
    withDeviceZone(zone, () => {
      // Sun Feb 21 3:30 PM EST.
      const result = getDefaultFormTimes({...base, now: new Date('2027-02-21T20:30:00Z'), cruiseDayToday: 2});
      expect(pickerDateToWallClock(result.startDate, result.startTime)).toEqual({
        year: 2027,
        month: 2,
        day: 21,
        hours: 16,
        minutes: 0,
      });
    });
  });

  it('never offers an hour the clocks skip', () => {
    // 1:15 AM EST on Tue Feb 23, the night the clocks go forward at 2:00: the next hour is 3:00 AM AST.
    const result = getDefaultFormTimes({...base, now: new Date('2027-02-23T06:15:00Z'), cruiseDayToday: 4});
    expect(pickerDateToWallClock(result.startDate, result.startTime)).toMatchObject({day: 23, hours: 3, minutes: 0});
  });

  it('uses the ship hour on an AST day', () => {
    // Wed Feb 24 9:15 PM AST is 01:15Z on the 25th.
    const result = getDefaultFormTimes({...base, now: new Date('2027-02-25T01:15:00Z'), cruiseDayToday: 5});
    expect(pickerDateToWallClock(result.startDate, result.startTime)).toMatchObject({day: 24, hours: 22});
  });

  it('opens on the cruise day asked for', () => {
    const result = getDefaultFormTimes({
      ...base,
      now: new Date('2027-02-21T20:30:00Z'),
      cruiseDay: 7,
      cruiseDayToday: 2,
    });
    expect(pickerDateToWallClock(result.startDate, result.startTime)).toMatchObject({day: 26, hours: 16});
  });

  it('rolls 24:00 to midnight of the next day when no day was asked for, and clamps to 23:00 when one was', () => {
    // 11:30 PM Sun Feb 21 EST.
    const now = new Date('2027-02-22T04:30:00Z');
    const rolled = getDefaultFormTimes({...base, now, cruiseDayToday: 2});
    expect(pickerDateToWallClock(rolled.startDate, rolled.startTime)).toMatchObject({day: 22, hours: 0});
    const clamped = getDefaultFormTimes({...base, now, cruiseDay: 2, cruiseDayToday: 2});
    expect(pickerDateToWallClock(clamped.startDate, clamped.startTime)).toMatchObject({day: 21, hours: 23});
    const lastDay = getDefaultFormTimes({...base, now, cruiseDayToday: 8});
    expect(pickerDateToWallClock(lastDay.startDate, lastDay.startTime)).toMatchObject({day: 27, hours: 23});
  });

  it('does not use the device hour', () => {
    // 01:30 on the ship is 07:30 in Kolkata; the default is the ship's 2 AM.
    withDeviceZone('Asia/Kolkata', () => {
      const result = getDefaultFormTimes({...base, now: new Date('2027-02-21T06:30:00Z'), cruiseDayToday: 2});
      expect(result.startTime).toEqual({hours: 2, minutes: 0});
    });
  });
});

describe('getShipTimeLabel', () => {
  const label = (month: number, day: number, hours: number, minutes: number = 0) =>
    getShipTimeLabel(
      {startDate: wallClockToPickerDate({year: 2027, month, day}), startTime: {hours, minutes}},
      SHIP_ZONES_2027,
      new Date('2027-02-20T12:00:00Z'),
    );

  it('is the ship offset at the date and time on the form', () => {
    expect(label(2, 21, 14)).toBe('Ship time (GMT-5)');
    expect(label(2, 24, 14)).toBe('Ship time (GMT-4)');
    expect(label(2, 27, 9)).toBe('Ship time (GMT-5)');
  });

  it('follows the change within a day', () => {
    expect(label(2, 23, 1, 59)).toBe('Ship time (GMT-5)');
    expect(label(2, 23, 3, 0)).toBe('Ship time (GMT-4)');
    expect(label(2, 25, 0, 59)).toBe('Ship time (GMT-4)');
    expect(label(2, 25, 2, 0)).toBe('Ship time (GMT-5)');
  });

  it('labels the skipped hour with the zone it moves into and the repeated hour with its first pass', () => {
    expect(label(2, 23, 2, 30)).toBe('Ship time (GMT-4)');
    expect(label(2, 25, 1, 30)).toBe('Ship time (GMT-4)');
  });

  it('is the port offset before the table starts', () => {
    expect(label(2, 10, 12)).toBe('Ship time (GMT-5)');
  });
});

describe('the pass of the repeated hour (Feb 25 01:00-01:59, first pass 05:xxZ, second pass 06:xxZ)', () => {
  const values = {
    startDate: wallClockToPickerDate({year: 2027, month: 2, day: 25}),
    startTime: {hours: 1, minutes: 30},
  };
  const label = (now: string, original?: Parameters<typeof getShipTimeLabel>[3]) =>
    getShipTimeLabel(values, SHIP_ZONES_2027, new Date(now), original);

  it('is the first pass (GMT-4) for a new item before the first pass has begun', () => {
    expect(label('2027-02-24T12:00:00Z')).toBe('Ship time (GMT-4)');
    expect(label('2027-02-25T04:59:59Z')).toBe('Ship time (GMT-4)');
  });

  it('is the second pass (GMT-5) for a new item once the first pass has begun, as the server reads it', () => {
    // 01:30 AST is 05:30Z, so the first pass of 01:30 has begun at 05:30Z and the second begins at 06:30Z.
    expect(label('2027-02-25T05:30:00Z')).toBe('Ship time (GMT-5)');
    expect(label('2027-02-25T06:29:59Z')).toBe('Ship time (GMT-5)');
  });

  it('goes back to the first pass for a new item once both have passed', () => {
    expect(label('2027-02-25T06:30:00Z')).toBe('Ship time (GMT-4)');
    expect(label('2027-03-01T12:00:00Z')).toBe('Ship time (GMT-4)');
  });

  it('keeps an edited item on its own pass while the wall clock is unchanged', () => {
    const onSecond = {...values, timeZoneID: NY};
    const onFirst = {...values, timeZoneID: PR};
    expect(label('2027-02-24T12:00:00Z', onSecond)).toBe('Ship time (GMT-5)');
    expect(label('2027-02-25T05:45:00Z', onFirst)).toBe('Ship time (GMT-4)');
    // Changing the time of day follows the new time, not the old pass.
    const moved = getShipTimeLabel(
      {...values, startTime: {hours: 14, minutes: 0}},
      SHIP_ZONES_2027,
      new Date('2027-02-24T12:00:00Z'),
      onFirst,
    );
    expect(moved).toBe('Ship time (GMT-5)');
  });

  it('drops the item zone once the start is changed, so the label and the server agree', () => {
    // 1:30 AM Fri Feb 26 (EST) moved to 1:30 AM Thu Feb 25, the repeated hour. Sending the old EST zone would put it on
    // the second pass (06:30Z) while the form says first; with no zone the server uses the first, as the label does.
    const fez = {
      startTime: '2027-02-26T06:30:00.000Z',
      endTime: '2027-02-26T07:00:00.000Z',
      timeZoneID: NY,
    };
    const now = new Date('2026-12-20T15:00:00Z');
    const original = {...getFormTimesFromSchedule(fez, SHIP_ZONES_2027, now), timeZoneID: fez.timeZoneID};
    expect(getEditTimeZoneID(original, original)).toBe(NY);
    const moved = {
      startDate: wallClockToPickerDate({year: 2027, month: 2, day: 25}),
      startTime: {hours: 1, minutes: 30},
    };
    expect(getEditTimeZoneID(moved, original)).toBeUndefined();
    expect(getShipTimeLabel(moved, SHIP_ZONES_2027, now, original)).toBe('Ship time (GMT-4)');
  });

  it('places an unsent item the same way (the outbox projection)', () => {
    const source = {startTime: '2027-02-25T01:30:00', endTime: '2027-02-25T02:00:00'};
    expect(
      resolveScheduleTimes(source, SHIP_ZONES_2027, new Date('2027-02-24T12:00:00Z'))?.startTime.toISOString(),
    ).toBe('2027-02-25T05:30:00.000Z');
    expect(
      resolveScheduleTimes(source, SHIP_ZONES_2027, new Date('2027-02-25T05:40:00Z'))?.startTime.toISOString(),
    ).toBe('2027-02-25T06:30:00.000Z');
  });
});

describe('resolveScheduleTimes', () => {
  it('places an unsent wall clock and keeps its length across a change', () => {
    const times = resolveScheduleTimes(
      {startTime: '2027-02-22T23:30:00', endTime: '2027-02-23T02:30:00'},
      SHIP_ZONES_2027,
      new Date('2027-02-20T12:00:00Z'),
    );
    expect(times?.startTime.toISOString()).toBe('2027-02-23T04:30:00.000Z');
    expect(times?.endTime.getTime()).toBe((times?.startTime.getTime() ?? 0) + 3 * 3600000);
    expect(times?.timeZoneID).toBe(NY);
  });

  it('is undefined for anything that is not a pair of wall clocks', () => {
    expect(resolveScheduleTimes({startTime: 'soon', endTime: 'later'}, SHIP_ZONES_2027, new Date(0))).toBeUndefined();
    expect(
      resolveScheduleTimes(
        {startTime: '2027-02-24T18:00:00.000Z', endTime: '2027-02-24T18:45:00.000Z'},
        SHIP_ZONES_2027,
        new Date(0),
      ),
    ).toBeUndefined();
  });
});
