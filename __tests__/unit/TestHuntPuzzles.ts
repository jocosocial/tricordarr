import {
  assertStickersWithinLimits,
  hintsToJson,
  MAX_HUNT_STICKERS,
  parseHintsJson,
  parseHuntFileJson,
  parseHuntPuzzlesJson,
} from '#src/Libraries/Admin/HuntPuzzles';

describe('parseHuntPuzzlesJson', () => {
  it('returns an empty list for blank input', () => {
    expect(parseHuntPuzzlesJson('')).toEqual([]);
    expect(parseHuntPuzzlesJson('   ')).toEqual([]);
  });

  it('parses a puzzle object', () => {
    expect(
      parseHuntPuzzlesJson(
        '[{"title":"One","body":"Body","answer":"42","unlockTime":"2026-01-01T12:00:00.000Z","hints":{"1":"even"}}]',
      ),
    ).toEqual([
      {
        title: 'One',
        body: 'Body',
        answer: '42',
        hints: {1: 'even'},
        unlockTime: '2026-01-01T12:00:00.000Z',
      },
    ]);
  });

  it('rejects non-array JSON', () => {
    expect(() => parseHuntPuzzlesJson('{"title":"nope"}')).toThrow('Puzzles must be a JSON array.');
  });

  it('keeps a sticker as bare base64', () => {
    const parseSticker = (sticker: unknown) =>
      parseHuntPuzzlesJson(JSON.stringify([{title: 'One', body: 'Body', answer: '42', sticker}]))[0];
    expect(parseSticker('QUJD').sticker).toBe('QUJD');
    expect(parseSticker('data:image/png;base64,QU\nJD').sticker).toBe('QUJD');
    expect(parseSticker('')).not.toHaveProperty('sticker');
    expect(parseSticker(null)).not.toHaveProperty('sticker');
    expect(() => parseSticker(7)).toThrow('Puzzle 1 sticker must be a base64 string.');
  });
});

describe('parseHuntFileJson', () => {
  const puzzle = {title: 'One', body: 'Body', answer: '42', hints: {}, sticker: 'QUJD'};

  it('reads an array of puzzles', () => {
    expect(parseHuntFileJson(JSON.stringify([puzzle]))).toEqual({puzzles: [puzzle]});
  });

  it('reads a whole hunt', () => {
    const hunt = {title: 'Hunt', description: 'About', puzzles: [puzzle]};
    expect(parseHuntFileJson(JSON.stringify(hunt))).toEqual(hunt);
  });

  it('rejects a file without puzzles', () => {
    expect(() => parseHuntFileJson('nope')).toThrow('The file must be valid JSON.');
    expect(() => parseHuntFileJson('{"title":"Hunt"}')).toThrow('Puzzles must be a JSON array.');
    expect(() => parseHuntFileJson('null')).toThrow('Puzzles must be a JSON array.');
    expect(() => parseHuntFileJson('[]')).toThrow('The file has no puzzles.');
  });
});

describe('assertStickersWithinLimits', () => {
  const withSticker = {title: 'One', body: 'Body', answer: '42', hints: {}, sticker: 'QUJD'};
  const withoutSticker = {title: 'Two', body: 'Body', answer: '42', hints: {}};

  it('counts stickers, not puzzles', () => {
    const full = Array(MAX_HUNT_STICKERS).fill(withSticker);
    expect(() => assertStickersWithinLimits([...full, withoutSticker], 100)).not.toThrow();
    expect(() => assertStickersWithinLimits([...full, withSticker], 100)).toThrow('at most 20 stickers');
  });

  it('names the puzzle whose sticker is too large', () => {
    expect(() => assertStickersWithinLimits([withoutSticker, withSticker], 3)).toThrow('Puzzle 2 sticker:');
  });
});

describe('parseHintsJson', () => {
  it('parses a string map', () => {
    expect(parseHintsJson('{"a":"b"}')).toEqual({a: 'b'});
  });

  it('rejects arrays', () => {
    expect(() => parseHintsJson('["nope"]')).toThrow('Hints must be a JSON object');
  });
});

describe('hintsToJson', () => {
  it('stringifies an empty map as an object', () => {
    expect(hintsToJson()).toBe('{}');
    expect(JSON.parse(hintsToJson({a: 'b'}))).toEqual({a: 'b'});
  });
});
