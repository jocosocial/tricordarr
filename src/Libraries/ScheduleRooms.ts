/**
 * The Rooms screen of the schedule: rooms down the side, hours across the top, an event as a block. Pure, so the grouping
 * and the lanes can be tested. Positions are in minutes of real time from the start of the window (a cruise day, which
 * is 23 or 25 hours long when the clocks change), so the view never does clock arithmetic of its own.
 */

/** What the view needs to know of an event. */
export interface RoomItem {
  startTime?: string;
  endTime?: string;
  location?: string;
}

/** The name of a room, and the deck part of its location when there is one. */
export interface RoomPlace {
  name: string;
  deck: string;
}

/** The room name given to events without a location. */
export const NO_ROOM_NAME = 'No location';

/**
 * Split a location such as "Hudson Room, Deck 3, Forward" into the room and where it is. The deck part starts at the
 * first ", Deck". A location without one is a room with no deck, such as "Whole Ship".
 */
export const parseRoomPlace = (location: string | undefined): RoomPlace => {
  const trimmed = location?.trim();
  if (!trimmed) {
    return {name: NO_ROOM_NAME, deck: ''};
  }
  const match = /^(.*?),\s*(Deck\b.*)$/i.exec(trimmed);
  return match ? {name: match[1].trim(), deck: match[2].trim()} : {name: trimmed, deck: ''};
};

/** An item placed on its room's row. Minutes count from the start of the window, and are clipped to it. */
export interface RoomBlock<T> {
  item: T;
  /** The lane the block is in: 0 is the top. Blocks that overlap in time never share one. */
  lane: number;
  startMinutes: number;
  endMinutes: number;
}

/** One room and everything in it. */
export interface RoomRow<T> {
  /** Unique per room. */
  key: string;
  name: string;
  deck: string;
  /** How many lanes the row needs: the most events that overlap in it at once, never less than one. */
  lanes: number;
  blocks: RoomBlock<T>[];
}

const MS_PER_MINUTE = 60 * 1000;

/**
 * Group items by room and give each a lane, so that overlapping events in one room stack and the others share a line.
 * Rooms are in alphabetical order. An item that does not overlap the window, or has no usable times, is left out, and one
 * that runs over its edge is clipped to it.
 * @param items The items to place.
 * @param windowStart The start of the window (see getCruiseDayWindow).
 * @param windowEnd The end of the window.
 */
export const buildRoomRows = <T extends RoomItem>(items: T[], windowStart: Date, windowEnd: Date): RoomRow<T>[] => {
  const windowStartMs = windowStart.getTime();
  const windowEndMs = windowEnd.getTime();
  const rooms = new Map<string, {place: RoomPlace; blocks: {item: T; start: number; end: number}[]}>();

  for (const item of items) {
    const start = item.startTime ? Date.parse(item.startTime) : NaN;
    const end = item.endTime ? Date.parse(item.endTime) : NaN;
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= windowStartMs || start >= windowEndMs) {
      continue;
    }
    const place = parseRoomPlace(item.location);
    // A room is named by its name alone, so the same room listed with two decks stays one row.
    const key = place.name.toLowerCase();
    const room = rooms.get(key) ?? {place, blocks: []};
    room.blocks.push({item, start: Math.max(start, windowStartMs), end: Math.min(end, windowEndMs)});
    rooms.set(key, room);
  }

  return [...rooms.entries()]
    .sort(([, a], [, b]) => a.place.name.localeCompare(b.place.name))
    .map(([key, room]) => {
      const sorted = [...room.blocks].sort((a, b) => a.start - b.start || a.end - b.end);
      // The end of the last block in each lane. A block goes in the first lane that is free when it starts.
      const laneEnds: number[] = [];
      const blocks = sorted.map(block => {
        let lane = laneEnds.findIndex(laneEnd => laneEnd <= block.start);
        if (lane === -1) {
          lane = laneEnds.length;
          laneEnds.push(block.end);
        } else {
          laneEnds[lane] = block.end;
        }
        return {
          item: block.item,
          lane,
          startMinutes: (block.start - windowStartMs) / MS_PER_MINUTE,
          endMinutes: (block.end - windowStartMs) / MS_PER_MINUTE,
        };
      });
      return {key, name: room.place.name, deck: room.place.deck, lanes: Math.max(1, laneEnds.length), blocks};
    });
};

/** An event longer than this is background to the day, such as an open room. The hours do not open on one. */
const LONG_BLOCK_MINUTES = 4 * 60;

/**
 * The minute the day gets going: the start of the first event that is not a long one, or of the first long one when
 * there is nothing else. Undefined for no events.
 */
export const getFirstBlockMinutes = <T>(rooms: RoomRow<T>[]): number | undefined => {
  const blocks = rooms.flatMap(room => room.blocks);
  const short = blocks.filter(block => block.endMinutes - block.startMinutes <= LONG_BLOCK_MINUTES);
  const starts = (short.length > 0 ? short : blocks).map(block => block.startMinutes);
  return starts.length > 0 ? Math.min(...starts) : undefined;
};

/**
 * How far to scroll the hours sideways to open on a moment: `minutes` into the window sits a quarter of the way in from
 * the left of the viewport, so a little of what came before shows. Never past either end.
 * @returns A positive distance, the amount the content is moved left.
 */
export const getRoomsInitialOffset = ({
  minutes,
  pixelsPerMinute,
  viewportWidth,
  contentWidth,
}: {
  minutes: number;
  pixelsPerMinute: number;
  viewportWidth: number;
  contentWidth: number;
}): number => {
  const maxOffset = Math.max(0, contentWidth - viewportWidth);
  const wanted = minutes * pixelsPerMinute - viewportWidth / 4;
  return Math.min(maxOffset, Math.max(0, wanted));
};

/**
 * How far the hours must be scrolled for a block to be in view, moving them no more than needed: not at all when it is in
 * view already. A block wider than the viewport only has to fill it.
 * @param offset How far they are scrolled now, a positive distance as in `getRoomsInitialOffset`.
 */
export const getRoomsOffsetToShow = ({
  offset,
  block,
  pixelsPerMinute,
  viewportWidth,
}: {
  offset: number;
  block: Pick<RoomBlock<unknown>, 'startMinutes' | 'endMinutes'>;
  pixelsPerMinute: number;
  viewportWidth: number;
}): number => {
  const start = block.startMinutes * pixelsPerMinute;
  const end = block.endMinutes * pixelsPerMinute;
  const lowest = Math.min(start, end - viewportWidth);
  const highest = Math.max(start, end - viewportWidth);
  return Math.max(0, Math.min(highest, Math.max(lowest, offset)));
};
