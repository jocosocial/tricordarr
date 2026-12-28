import {assertBase64WithinSizeLimit, getBase64FromDataURI} from '#src/Libraries/ImageSize';
import type {HuntPuzzleCreateData} from '#src/Structs/AdminControllerStructs';

/** The most stickers Swiftarr takes in one hunt. It has no client setting for this. */
export const MAX_HUNT_STICKERS = 20;

/** What a hunt file holds. The title and description are only there when the file is a whole hunt. */
export interface HuntFileContents {
  title?: string;
  description?: string;
  puzzles: HuntPuzzleCreateData[];
}

/**
 * Parse the hunt-create puzzles JSON field into API payloads.
 * @throws Error when the JSON is invalid or not an array of puzzle objects.
 */
export const parseHuntPuzzlesJson = (raw: string): HuntPuzzleCreateData[] => {
  const trimmed = raw.trim();
  if (!trimmed) {
    return [];
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    throw new Error('Puzzles must be valid JSON.');
  }
  return parsePuzzleArray(parsed);
};

/**
 * Parse a hunt file: either an array of puzzles, or the whole hunt object that the website takes.
 * @throws Error when the JSON is invalid or has no valid puzzles.
 */
export const parseHuntFileJson = (raw: string): HuntFileContents => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('The file must be valid JSON.');
  }
  const hunt =
    parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : {};
  const puzzles = parsePuzzleArray(Array.isArray(parsed) ? parsed : hunt.puzzles);
  if (puzzles.length === 0) {
    throw new Error('The file has no puzzles.');
  }
  return {
    title: typeof hunt.title === 'string' ? hunt.title : undefined,
    description: typeof hunt.description === 'string' ? hunt.description : undefined,
    puzzles,
  };
};

/** How many of these puzzles award a sticker. */
export const countStickers = (puzzles: HuntPuzzleCreateData[]): number =>
  puzzles.filter(puzzle => !!puzzle.sticker).length;

/**
 * Check stickers against the server's limits, so that a hunt it would refuse isn't uploaded first.
 * @throws Error when there are too many stickers or one is too large.
 */
export const assertStickersWithinLimits = (puzzles: HuntPuzzleCreateData[], maxImageSize: number): void => {
  if (countStickers(puzzles) > MAX_HUNT_STICKERS) {
    throw new Error(`A hunt can have at most ${MAX_HUNT_STICKERS} stickers.`);
  }
  puzzles.forEach((puzzle, index) => {
    if (!puzzle.sticker) {
      return;
    }
    try {
      assertBase64WithinSizeLimit(puzzle.sticker, maxImageSize);
    } catch (error) {
      throw new Error(`Puzzle ${index + 1} sticker: ${error instanceof Error ? error.message : String(error)}`);
    }
  });
};

/**
 * Parse a hints map from a JSON object string.
 * @throws Error when the JSON is invalid or is not a string-to-string object.
 */
export const parseHintsJson = (raw: string): Record<string, string> => {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {};
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    throw new Error('Hints must be valid JSON.');
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Hints must be a JSON object of string keys to string values.');
  }
  const hints: Record<string, string> = {};
  Object.entries(parsed as Record<string, unknown>).forEach(([key, value]) => {
    if (typeof value !== 'string') {
      throw new Error(`Hint "${key}" must be a string.`);
    }
    hints[key] = value;
  });
  return hints;
};

/**
 * Format stored hints for the puzzle editor field.
 */
export const hintsToJson = (hints?: Record<string, string>): string => {
  if (!hints || Object.keys(hints).length === 0) {
    return '{}';
  }
  return JSON.stringify(hints, null, 2);
};

const parsePuzzleArray = (parsed: unknown): HuntPuzzleCreateData[] => {
  if (!Array.isArray(parsed)) {
    throw new Error('Puzzles must be a JSON array.');
  }
  return parsed.map((item, index) => parseOnePuzzle(item, index));
};

const parseOnePuzzle = (item: unknown, index: number): HuntPuzzleCreateData => {
  if (!item || typeof item !== 'object') {
    throw new Error(`Puzzle ${index + 1} must be an object.`);
  }
  const puzzle = item as Record<string, unknown>;
  if (typeof puzzle.title !== 'string' || typeof puzzle.body !== 'string' || typeof puzzle.answer !== 'string') {
    throw new Error(`Puzzle ${index + 1} needs title, body, and answer strings.`);
  }
  const hints =
    puzzle.hints && typeof puzzle.hints === 'object' && !Array.isArray(puzzle.hints)
      ? Object.fromEntries(
          Object.entries(puzzle.hints as Record<string, unknown>).map(([key, value]) => {
            if (typeof value !== 'string') {
              throw new Error(`Puzzle ${index + 1} hint "${key}" must be a string.`);
            }
            return [key, value];
          }),
        )
      : {};
  const data: HuntPuzzleCreateData = {
    title: puzzle.title,
    body: puzzle.body,
    answer: puzzle.answer,
    hints,
  };
  if (typeof puzzle.unlockTime === 'string' && puzzle.unlockTime.length > 0) {
    data.unlockTime = puzzle.unlockTime;
  }
  if (puzzle.sticker !== undefined && puzzle.sticker !== null) {
    if (typeof puzzle.sticker !== 'string') {
      throw new Error(`Puzzle ${index + 1} sticker must be a base64 string.`);
    }
    // The server only decodes bare base64. An empty sticker is left out, because the server miscounts those.
    const sticker = getBase64FromDataURI(puzzle.sticker);
    if (sticker) {
      data.sticker = sticker;
    }
  }
  return data;
};
