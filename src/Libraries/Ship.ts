import {createLogger} from '#src/Libraries/Logger';
import type {ProfilePublicData} from '#src/Structs/ControllerStructs';

const logger = createLogger('Ship');

/**
 * Guess the deck number from a location string.
 * ChatGPT wrote this.
 * @param location
 */
export const guessDeckNumber = (location?: string): number | undefined => {
  if (!location) {
    return undefined;
  }
  logger.debug('Matching location', location);
  // deckMatch typically catches Events that come from Sched.
  const deckMatch = location.match(/deck (\d+)/i);
  if (deckMatch) {
    return parseInt(deckMatch[1], 10);
  }
  // roomMatch can catch room numbers that are entered by users.
  const roomMatch = location.match(/(room|rm)? ?(\d{4,5})/i);
  if (roomMatch) {
    const roomNumberString = roomMatch[roomMatch.length - 1];
    if (roomNumberString.length === 4) {
      return parseInt(roomNumberString.substring(0, 1), 10);
    } else if (roomNumberString.length === 5) {
      return parseInt(roomNumberString.substring(0, 2), 10);
    }
  }
  // No deck number found.
  return undefined;
};

/**
 * Room name from a Sched-style location: text before the first comma or '('.
 * Matches Swiftarr `GET /api/v3/admin/feedback/roomlist` (prefix until `,` or `(`).
 * "Lower Main Dining Room, Deck 2, Aft" → "Lower Main Dining Room"
 */
export const getRoomName = (location?: string): string => {
  if (!location) {
    return '';
  }
  const match = /^[^,(]*/.exec(location);
  return (match?.[0] ?? '').trim();
};

/**
 * Unique room names from location strings, sorted alphabetically.
 * Duplicate names that differ only by case are collapsed to the first spelling seen.
 */
export const getUniqueRoomNames = (locations: readonly string[]): string[] => {
  const seen = new Map<string, string>();
  for (const location of locations) {
    const roomName = getRoomName(location);
    if (!roomName) {
      continue;
    }
    const key = roomName.toLowerCase();
    if (!seen.has(key)) {
      seen.set(key, roomName);
    }
  }
  return [...seen.values()].sort((a, b) => a.localeCompare(b));
};

/**
 * Location suggestions for a form: the user's own room first when known, then the server's locations, then a
 * joke entry that only shows with the room (kept from the old list).
 *
 * @param locationNames `displayName` of each server location, which matches what Sched puts in an event's
 * location. Empty while the list is loading or when the server predates the endpoint.
 */
export const getUserSuggestedLocations = (locationNames: string[], profilePublicData?: ProfilePublicData) => {
  if (profilePublicData?.roomNumber) {
    return [`Room ${profilePublicData.roomNumber}`]
      .concat(locationNames)
      .concat(['That place where I put that thing that time']);
  }
  return locationNames;
};
