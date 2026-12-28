import {
  applyHeldOrder,
  getRememberedHeldOrder,
  rememberHeldOrder,
  wasHeldUnderAnotherOrder,
} from '#src/Libraries/List/HeldOrder';

const getKey = (item: string) => item;
const held = (heldKeys: string, data: string) => applyHeldOrder(heldKeys.split(''), data.split(''), getKey).join('');

describe('applyHeldOrder', () => {
  it('returns the same array when the cache has not moved anything', () => {
    const data = ['a', 'b', 'c'];
    expect(applyHeldOrder(['a', 'b', 'c'], data, getKey)).toBe(data);
  });

  it('keeps a row where it was shown when the cache moves it', () => {
    // A reply sent c to the top of the cache.
    expect(held('abc', 'cab')).toBe('abc');
  });

  it('drops a row that has gone', () => {
    expect(held('abc', 'ac')).toBe('ac');
  });

  it('puts a new first row first', () => {
    expect(held('abc', 'nabc')).toBe('nabc');
  });

  it('puts a new first row first even when a held row has risen above its neighbors', () => {
    // c rose in the cache and n arrived above it. n belongs above a, not next to c at the bottom.
    expect(held('abc', 'ncab')).toBe('nabc');
  });

  it('puts a new row between the neighbors it sorts between', () => {
    expect(held('abc', 'canb')).toBe('anbc');
  });

  it('puts a newly loaded page at the end, after rows held out of place', () => {
    // c rose in the cache, then the next page brought d and e.
    expect(held('abc', 'cabde')).toBe('abcde');
  });

  it('shows everything in the cache order when the list held nothing', () => {
    expect(held('', 'abc')).toBe('abc');
  });

  it('shows the cache order when none of the held rows remain', () => {
    expect(held('xyz', 'abc')).toBe('abc');
  });
});

describe('rememberHeldOrder', () => {
  it('gives back the order only for the sort and filter it was held under', () => {
    rememberHeldOrder('route-1', 'newest', ['a', 'b']);
    expect(getRememberedHeldOrder('route-1', 'newest')).toEqual(['a', 'b']);
    expect(getRememberedHeldOrder('route-1', 'oldest')).toBeUndefined();
    expect(getRememberedHeldOrder('route-2', 'newest')).toBeUndefined();
  });
});

describe('wasHeldUnderAnotherOrder', () => {
  it('is true only when the route held an order under a different sort or filter', () => {
    rememberHeldOrder('route-3', 'newest', ['a']);
    expect(wasHeldUnderAnotherOrder('route-3', 'oldest')).toBe(true);
    expect(wasHeldUnderAnotherOrder('route-3', 'newest')).toBe(false);
    expect(wasHeldUnderAnotherOrder('route-never-seen', 'newest')).toBe(false);
  });
});
