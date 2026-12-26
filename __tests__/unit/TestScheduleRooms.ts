import {
  buildRoomRows,
  getFirstBlockMinutes,
  getRoomsInitialOffset,
  getRoomsOffsetToShow,
  NO_ROOM_NAME,
  parseRoomPlace,
} from '#src/Libraries/ScheduleRooms';

const windowStart = new Date('2027-02-21T08:00:00Z');
const windowEnd = new Date('2027-02-22T08:00:00Z');

const ev = (id: string, start: string, end: string, location?: string) => ({
  id,
  startTime: `2027-02-21T${start}:00Z`,
  endTime: `2027-02-21T${end}:00Z`,
  location,
});

describe('parseRoomPlace', () => {
  it('splits the room from its deck', () => {
    expect(parseRoomPlace('Hudson Room, Deck 3, Forward')).toEqual({name: 'Hudson Room', deck: 'Deck 3, Forward'});
    expect(parseRoomPlace('Sea View Pool, Deck 9')).toEqual({name: 'Sea View Pool', deck: 'Deck 9'});
  });

  it('keeps a comma that belongs to the name', () => {
    expect(parseRoomPlace('Kids Club / Hang 10, Deck 10, Midship').name).toBe('Kids Club / Hang 10');
  });

  it('is a room with no deck when there is none', () => {
    expect(parseRoomPlace('Whole Ship')).toEqual({name: 'Whole Ship', deck: ''});
  });

  it('names a missing location', () => {
    expect(parseRoomPlace(undefined).name).toBe(NO_ROOM_NAME);
    expect(parseRoomPlace('  ').name).toBe(NO_ROOM_NAME);
  });
});

describe('buildRoomRows', () => {
  it('groups by room, in alphabetical order, with their positions in minutes', () => {
    const rows = buildRoomRows(
      [
        ev('a', '12:00', '13:00', 'World Stage, Deck 2, Forward'),
        ev('b', '09:00', '10:30', 'Hudson Room, Deck 3, Forward'),
        ev('c', '14:00', '15:00', 'World Stage, Deck 2, Forward'),
      ],
      windowStart,
      windowEnd,
    );
    expect(rows.map(r => r.name)).toEqual(['Hudson Room', 'World Stage']);
    expect(rows[0].deck).toBe('Deck 3, Forward');
    expect(rows[0].blocks[0]).toMatchObject({lane: 0, startMinutes: 60, endMinutes: 150});
    expect(rows[1].blocks.map(b => b.item.id)).toEqual(['a', 'c']);
  });

  it('puts events that follow each other in one lane', () => {
    const [row] = buildRoomRows(
      [ev('a', '09:00', '10:00', 'X, Deck 1'), ev('b', '10:00', '11:00', 'X, Deck 1')],
      windowStart,
      windowEnd,
    );
    expect(row.lanes).toBe(1);
    expect(row.blocks.map(b => b.lane)).toEqual([0, 0]);
  });

  it('stacks overlapping events in lanes and reuses a lane that has come free', () => {
    const [row] = buildRoomRows(
      [
        ev('a', '09:00', '12:00', 'X, Deck 1'),
        ev('b', '10:00', '11:00', 'X, Deck 1'),
        ev('c', '10:30', '11:30', 'X, Deck 1'),
        ev('d', '11:00', '12:30', 'X, Deck 1'),
      ],
      windowStart,
      windowEnd,
    );
    expect(row.lanes).toBe(3);
    expect(Object.fromEntries(row.blocks.map(b => [b.item.id, b.lane]))).toEqual({a: 0, b: 1, c: 2, d: 1});
  });

  it('never gives two overlapping blocks of a room the same lane', () => {
    const items = Array.from({length: 30}, (_, i) =>
      ev(
        `e${i}`,
        `${String(8 + (i % 10)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`,
        `${String(10 + (i % 10)).padStart(2, '0')}:00`,
        'X, Deck 1',
      ),
    );
    const [row] = buildRoomRows(items, windowStart, windowEnd);
    const clashes = row.blocks.flatMap(a =>
      row.blocks.filter(
        b => a !== b && a.lane === b.lane && a.startMinutes < b.endMinutes && b.startMinutes < a.endMinutes,
      ),
    );
    expect(clashes).toHaveLength(0);
  });

  it('does not stack events in different rooms', () => {
    const rows = buildRoomRows(
      [ev('a', '09:00', '10:00', 'X, Deck 1'), ev('b', '09:00', '10:00', 'Y, Deck 1')],
      windowStart,
      windowEnd,
    );
    expect(rows.map(r => r.lanes)).toEqual([1, 1]);
  });

  it('treats one room on two decks as one row', () => {
    expect(
      buildRoomRows(
        [ev('a', '09:00', '10:00', 'Lounge, Deck 2'), ev('b', '11:00', '12:00', 'Lounge, Deck 3')],
        windowStart,
        windowEnd,
      ),
    ).toHaveLength(1);
  });

  it('clips events to the window and leaves out the ones outside it', () => {
    const rows = buildRoomRows(
      [
        ev('early', '06:00', '09:00', 'X, Deck 1'),
        {id: 'before', startTime: '2027-02-21T05:00:00Z', endTime: '2027-02-21T08:00:00Z', location: 'X, Deck 1'},
        {id: 'after', startTime: '2027-02-22T08:00:00Z', endTime: '2027-02-22T09:00:00Z', location: 'X, Deck 1'},
        {id: 'late', startTime: '2027-02-22T07:00:00Z', endTime: '2027-02-22T10:00:00Z', location: 'X, Deck 1'},
      ],
      windowStart,
      windowEnd,
    );
    const blocks = rows[0].blocks;
    expect(blocks.map(b => b.item.id)).toEqual(['early', 'late']);
    expect(blocks[0]).toMatchObject({startMinutes: 0, endMinutes: 60});
    expect(blocks[1]).toMatchObject({startMinutes: 23 * 60, endMinutes: 24 * 60});
  });

  it('measures a window that is 25 hours long in real minutes', () => {
    const longEnd = new Date('2027-02-22T09:00:00Z');
    const [row] = buildRoomRows(
      [{id: 'x', startTime: '2027-02-22T08:00:00Z', endTime: '2027-02-22T08:30:00Z', location: 'X'}],
      windowStart,
      longEnd,
    );
    expect(row.blocks[0].startMinutes).toBe(24 * 60);
  });

  it('skips items with bad times and groups no location together', () => {
    const rows = buildRoomRows(
      [
        {id: 'bad', startTime: 'nope', endTime: '2027-02-21T10:00:00Z', location: 'X'},
        {id: 'none', endTime: '2027-02-21T10:00:00Z'},
        ev('a', '09:00', '10:00'),
        ev('b', '09:00', '10:00', ''),
      ],
      windowStart,
      windowEnd,
    );
    expect(rows).toHaveLength(1);
    expect(rows[0].name).toBe(NO_ROOM_NAME);
    expect(rows[0].lanes).toBe(2);
  });

  it('is empty for nothing', () => {
    expect(buildRoomRows([], windowStart, windowEnd)).toEqual([]);
  });
});

describe('getFirstBlockMinutes', () => {
  const first = (items: Parameters<typeof buildRoomRows>[0]) =>
    getFirstBlockMinutes(buildRoomRows(items, windowStart, windowEnd));
  const allDay = {startTime: '2027-02-21T08:00:00Z', endTime: '2027-02-22T07:00:00Z', location: 'Open Room'};

  it('skips an event that runs most of the day', () => {
    const start = '2027-02-21T14:00:00Z';
    const panel = {startTime: start, endTime: '2027-02-21T15:00:00Z', location: 'Main Stage'};
    expect(first([allDay, panel])).toBe((Date.parse(start) - windowStart.getTime()) / 60000);
  });

  it('takes the long one when there is nothing else, and nothing for no events', () => {
    expect(first([allDay])).toBe((Date.parse(allDay.startTime) - windowStart.getTime()) / 60000);
    expect(first([])).toBeUndefined();
  });
});

describe('getRoomsInitialOffset', () => {
  const base = {pixelsPerMinute: 3, viewportWidth: 800, contentWidth: 4320};

  it('puts the moment a quarter in from the left', () => {
    expect(getRoomsInitialOffset({...base, minutes: 600})).toBe(600 * 3 - 200);
  });

  it('never goes before the start or past the end', () => {
    expect(getRoomsInitialOffset({...base, minutes: 0})).toBe(0);
    expect(getRoomsInitialOffset({...base, minutes: 1440})).toBe(4320 - 800);
  });

  it('stays at the start when everything fits', () => {
    expect(getRoomsInitialOffset({...base, contentWidth: 700, minutes: 100})).toBe(0);
  });
});

describe('getRoomsOffsetToShow', () => {
  const show = (offset: number, startMinutes: number, endMinutes: number) =>
    getRoomsOffsetToShow({offset, block: {startMinutes, endMinutes}, pixelsPerMinute: 3, viewportWidth: 600});

  it('leaves a block that is in view alone', () => {
    expect(show(300, 120, 180)).toBe(300);
  });

  it('moves just enough to bring in a block past either edge', () => {
    expect(show(0, 240, 300)).toBe(900 - 600);
    expect(show(900, 240, 300)).toBe(720);
  });

  it('leaves a block wider than the viewport alone while it fills it', () => {
    expect(show(900, 120, 720)).toBe(900);
    expect(show(0, 120, 720)).toBe(360);
  });
});
