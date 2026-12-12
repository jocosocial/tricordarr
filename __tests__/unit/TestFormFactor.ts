import {getWidthClass, selectByWidthClass} from '#src/Libraries/Layout/FormFactor';

describe('getWidthClass', () => {
  it.each([
    [0, 'compact'],
    [375, 'compact'],
    [599, 'compact'],
    [600, 'medium'],
    [744, 'medium'],
    [839, 'medium'],
    [840, 'expanded'],
    [1024, 'expanded'],
  ])('classifies %d as %s', (width, expected) => {
    expect(getWidthClass(width)).toBe(expected);
  });
});

describe('selectByWidthClass', () => {
  it('returns the exact class value', () => {
    expect(selectByWidthClass('medium', {compact: 1, medium: 2, expanded: 3})).toBe(2);
  });

  it('inherits from the next narrower class', () => {
    expect(selectByWidthClass('expanded', {compact: 1, medium: 2})).toBe(2);
    expect(selectByWidthClass('expanded', {compact: 1})).toBe(1);
    expect(selectByWidthClass('medium', {compact: 1})).toBe(1);
  });

  it('never inherits from a wider class', () => {
    expect(selectByWidthClass('compact', {expanded: 3})).toBeUndefined();
    expect(selectByWidthClass('medium', {expanded: 3})).toBeUndefined();
  });

  it('falls back to default', () => {
    expect(selectByWidthClass('compact', {expanded: 3, default: 0})).toBe(0);
  });

  it('treats falsy non-undefined values as matches', () => {
    expect(selectByWidthClass('expanded', {compact: 1, medium: 0})).toBe(0);
  });
});
