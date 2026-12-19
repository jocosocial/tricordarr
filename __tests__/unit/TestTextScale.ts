import {
  CHROME_TEXT_SCALE_MAX,
  createTextScale,
  formatTextScale,
  indexToTextScale,
  resolveTextScale,
  scaleFonts,
  TEXT_SCALE_STOPS,
  textScaleToIndex,
} from '#src/Libraries/TextScale';

describe('resolveTextScale', () => {
  it('returns null for anything that is not a number in range', () => {
    for (const raw of [null, undefined, 'x', NaN, Infinity, 0.5, 0, 2.5, -1]) {
      expect(resolveTextScale(raw)).toBeNull();
    }
  });

  it('snaps to the nearest stop', () => {
    expect(resolveTextScale(1)).toBe(1);
    expect(resolveTextScale(1.14)).toBe(1.15);
    expect(resolveTextScale(1.9)).toBe(1.8);
    expect(resolveTextScale(2)).toBe(2);
  });
});

describe('slider index conversion', () => {
  it('round trips every stop', () => {
    TEXT_SCALE_STOPS.forEach((stop, index) => {
      expect(textScaleToIndex(stop)).toBe(index);
      expect(indexToTextScale(index)).toBe(stop);
    });
  });

  it('clamps out of range indexes', () => {
    expect(indexToTextScale(-3)).toBeNull();
    expect(indexToTextScale(99)).toBe(2);
  });
});

describe('formatTextScale', () => {
  it('formats Default and percentages', () => {
    expect(formatTextScale(null)).toBe('Default');
    expect(formatTextScale(1.3)).toBe('130%');
    expect(formatTextScale(1.15)).toBe('115%');
  });
});

describe('scaleFonts', () => {
  it('scales fontSize and lineHeight and leaves other entries', () => {
    const fonts = {a: {fontSize: 10, lineHeight: 20, fontFamily: 'x'}, b: {fontSize: 4}, c: 'plain'};
    expect(scaleFonts(fonts, px => px * 2)).toEqual({
      a: {fontSize: 20, lineHeight: 40, fontFamily: 'x'},
      b: {fontSize: 8},
      c: 'plain',
    });
  });
});

describe('createTextScale', () => {
  it('is the identity at Default regardless of device scale', () => {
    const ts = createTextScale({appScale: null, deviceScale: 1.5});
    expect(ts.followsDevice).toBe(true);
    expect(ts.scale).toBe(1);
    expect(ts.toToken(16)).toBe(16);
    expect(ts.toChromeToken(16)).toBe(16);
  });

  it('renders at exactly the chosen percentage whatever the device scale', () => {
    for (const deviceScale of [0.85, 1, 1.35, 2.5]) {
      const ts = createTextScale({appScale: 1.5, deviceScale});
      expect(ts.toRendered(ts.toToken(16))).toBeCloseTo(24);
    }
  });

  it('caps chrome', () => {
    const ts = createTextScale({appScale: 2, deviceScale: 1});
    expect(ts.chromeScale).toBe(CHROME_TEXT_SCALE_MAX);
    expect(ts.toRendered(ts.toChromeToken(10))).toBeCloseTo(13);
    expect(ts.toRendered(ts.toToken(10))).toBeCloseTo(20);
  });

  it('guards a bad device scale', () => {
    expect(createTextScale({appScale: 1.5, deviceScale: 0}).toToken(10)).toBe(15);
  });
});
