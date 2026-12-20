import {getCruiseDayWindow, getMinutesIntoDay, getTimeSlots} from '#src/Libraries/Time/DayPlannerTime';

import {SHIP_ZONES_2027} from '#tests/fixtures/ShipTimeTables';

const startDate = new Date('2027-02-20T05:00:00Z');
const HOUR = 3600000;
const window = (cruiseDay: number, boundary: number = 3) =>
  getCruiseDayWindow(startDate, cruiseDay, boundary, SHIP_ZONES_2027);
const hoursLong = (cruiseDay: number, boundary: number = 3) => {
  const {dayStart, dayEnd} = window(cruiseDay, boundary);
  return (dayEnd.getTime() - dayStart.getTime()) / HOUR;
};
/** The hour-mark labels of a day, in order. */
const hourLabels = (cruiseDay: number, boundary: number = 3) => {
  const {dayStart, dayEnd} = window(cruiseDay, boundary);
  const rows = (dayEnd.getTime() - dayStart.getTime()) / (15 * 60000);
  return getTimeSlots(dayStart, SHIP_ZONES_2027, rows, 15)
    .filter(slot => slot.hourLabel)
    .map(slot => (slot.offsetLabel ? `${slot.hourLabel} ${slot.offsetLabel}` : slot.hourLabel));
};

describe('getCruiseDayWindow on the 2027 table with a 3 AM boundary', () => {
  it('makes day 3 (Mon Feb 22) 23 hours and day 5 (Wed Feb 24) 25 hours', () => {
    expect(hoursLong(1)).toBe(24);
    expect(hoursLong(2)).toBe(24);
    expect(hoursLong(3)).toBe(23);
    expect(hoursLong(4)).toBe(24);
    expect(hoursLong(5)).toBe(25);
    expect(hoursLong(6)).toBe(24);
    expect(hoursLong(7)).toBe(24);
  });

  it('starts each day at 03:00 on the ship clocks that day', () => {
    // Day 3 starts 03:00 EST (08:00Z). Day 4 starts 03:00 AST, which is exactly the change (07:00Z). Day 6 starts 03:00 EST.
    expect(window(3).dayStart.toISOString()).toBe('2027-02-22T08:00:00.000Z');
    expect(window(4).dayStart.toISOString()).toBe('2027-02-23T07:00:00.000Z');
    expect(window(5).dayStart.toISOString()).toBe('2027-02-24T07:00:00.000Z');
    expect(window(6).dayStart.toISOString()).toBe('2027-02-25T08:00:00.000Z');
  });

  it('leaves no gap and no overlap between days, so no item is dropped for the hour it starts in', () => {
    for (let day = 1; day < 8; day++) {
      expect(window(day).dayEnd.getTime()).toBe(window(day + 1).dayStart.getTime());
    }
    // Every quarter hour of the sailing is in exactly one day (days 1-8 from the first start to the last end).
    const first = window(1).dayStart.getTime();
    const last = window(8).dayEnd.getTime();
    let checked = 0;
    for (let ms = first; ms < last; ms += 15 * 60000) {
      const containing = [1, 2, 3, 4, 5, 6, 7, 8].filter(
        day => getMinutesIntoDay(window(day).dayStart, window(day).dayEnd, new Date(ms)) !== null,
      );
      expect(containing).toHaveLength(1);
      checked++;
    }
    expect(checked).toBe((last - first) / (15 * 60000));
  });

  it('puts the hours skipped and repeated by the changes inside a day, midnight to midnight with no boundary', () => {
    expect(hoursLong(4, 0)).toBe(23);
    expect(hoursLong(6, 0)).toBe(25);
    expect(window(4, 0).dayStart.toISOString()).toBe('2027-02-23T05:00:00.000Z');
    expect(window(4, 0).dayEnd.toISOString()).toBe('2027-02-24T04:00:00.000Z');
  });
});

describe('getTimeSlots on the 2027 table', () => {
  it('draws 23 hours for day 3, with no 2 AM and no offsets', () => {
    expect(hourLabels(3)).toEqual([
      '3 AM',
      '4 AM',
      '5 AM',
      '6 AM',
      '7 AM',
      '8 AM',
      '9 AM',
      '10 AM',
      '11 AM',
      '12 PM',
      '1 PM',
      '2 PM',
      '3 PM',
      '4 PM',
      '5 PM',
      '6 PM',
      '7 PM',
      '8 PM',
      '9 PM',
      '10 PM',
      '11 PM',
      '12 AM',
      '1 AM',
    ]);
  });

  it('draws 25 hours for day 5, with the repeated hour and the hours after it carrying the offset', () => {
    const labels = hourLabels(5);
    expect(labels).toHaveLength(25);
    expect(labels.slice(0, 22)).toEqual([
      '3 AM',
      '4 AM',
      '5 AM',
      '6 AM',
      '7 AM',
      '8 AM',
      '9 AM',
      '10 AM',
      '11 AM',
      '12 PM',
      '1 PM',
      '2 PM',
      '3 PM',
      '4 PM',
      '5 PM',
      '6 PM',
      '7 PM',
      '8 PM',
      '9 PM',
      '10 PM',
      '11 PM',
      '12 AM',
    ]);
    expect(labels.slice(22)).toEqual(['1 AM GMT-4', '1 AM GMT-5', '2 AM GMT-5']);
  });

  it('draws a normal day with plain hour labels', () => {
    const labels = hourLabels(2);
    expect(labels).toHaveLength(24);
    expect(labels.every(label => !label.includes('GMT'))).toBe(true);
  });

  it('labels the row after the change in the zone at that row, and marks only hour rows', () => {
    const {dayStart, dayEnd} = window(5);
    const rows = (dayEnd.getTime() - dayStart.getTime()) / (15 * 60000);
    const slots = getTimeSlots(dayStart, SHIP_ZONES_2027, rows, 15);
    expect(rows).toBe(100);
    expect(slots.filter(slot => slot.hourLabel)).toHaveLength(25);
    expect(slots.filter(slot => slot.slotType === 'halfHour')).toHaveLength(25);
    // 06:00Z is the first row of the second pass.
    const second = slots.find(slot => slot.time.toISOString() === '2027-02-25T06:00:00.000Z');
    // The hour and the offset come apart, so the offset can be drawn small on a line of its own.
    expect(second?.hourLabel).toBe('1 AM');
    expect(second?.offsetLabel).toBe('GMT-5');
    expect(slots[0].offsetLabel).toBeUndefined();
    expect(slots[1].hourLabel).toBe('');
  });

  it('adds an end label row in the zone it falls in', () => {
    const {dayStart, dayEnd} = window(5);
    const rows = (dayEnd.getTime() - dayStart.getTime()) / (15 * 60000) + 1;
    const slots = getTimeSlots(dayStart, SHIP_ZONES_2027, rows, 15);
    // 08:00Z on Feb 25 is 3 AM EST: the same label as the first row at a different offset, so both carry it.
    expect(slots[rows - 1]).toMatchObject({hourLabel: '3 AM', offsetLabel: 'GMT-5'});
    expect(slots[0]).toMatchObject({hourLabel: '3 AM', offsetLabel: 'GMT-4'});
  });
});

describe('getMinutesIntoDay', () => {
  it('is elapsed time, so the now-line is right after a clock change inside the day', () => {
    const {dayStart, dayEnd} = window(5);
    // 02:00 EST on Thursday is 07:00Z, 24 hours after the day started at 07:00Z the day before.
    expect(getMinutesIntoDay(dayStart, dayEnd, new Date('2027-02-25T07:00:00Z'))).toBe(24 * 60);
    // 01:30 EST (second pass) is 22.5 hours of wall clock after 03:00 AST but 23.5 hours of real time.
    expect(getMinutesIntoDay(dayStart, dayEnd, new Date('2027-02-25T06:30:00Z'))).toBe(23.5 * 60);
    expect(getMinutesIntoDay(dayStart, dayEnd, dayEnd)).toBeNull();
  });
});
