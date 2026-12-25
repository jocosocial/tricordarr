import {getFirstVisibleIndex, getGridAnchorIndex, getGridPlaceIndex} from '#src/Libraries/List/GridScrollAnchor';

describe('getFirstVisibleIndex', () => {
  it('returns the smallest index and skips tokens without one', () => {
    expect(getFirstVisibleIndex([7, null, 5, undefined, 9])).toBe(5);
  });

  it('returns undefined when nothing is visible', () => {
    expect(getFirstVisibleIndex([])).toBeUndefined();
    expect(getFirstVisibleIndex([null])).toBeUndefined();
  });
});

describe('getGridAnchorIndex', () => {
  it('does not anchor at the top', () => {
    expect(getGridAnchorIndex(undefined, 3)).toBeUndefined();
    expect(getGridAnchorIndex(0, 3)).toBeUndefined();
    expect(getGridAnchorIndex(2, 3)).toBeUndefined();
  });

  it('snaps to the start of the row under the new column count', () => {
    expect(getGridAnchorIndex(10, 4)).toBe(8);
    expect(getGridAnchorIndex(10, 2)).toBe(10);
    expect(getGridAnchorIndex(11, 1)).toBe(11);
  });
});

describe('getGridPlaceIndex', () => {
  it('keeps the open item in place while it is on screen', () => {
    expect(getGridPlaceIndex([5, 6, 7, 8], index => index === 7)).toBe(7);
  });

  it('keeps the first item in place when the open one is off screen or there is none', () => {
    expect(getGridPlaceIndex([8, 6, 7, 5], index => index === 40)).toBe(5);
    expect(getGridPlaceIndex([], () => true)).toBeUndefined();
  });
});
