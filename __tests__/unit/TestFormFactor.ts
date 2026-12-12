import {
  createFormFactor,
  decodeFormFactorKey,
  encodeFormFactorKey,
  getWidthClass,
  selectByWidthClass,
  withContainerWidth,
} from '#src/Libraries/Layout/FormFactor';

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

describe('createFormFactor', () => {
  it('derives the flags from the width class', () => {
    expect(createFormFactor({widthClass: 'medium', isLandscape: false, isTabletDevice: true})).toMatchObject({
      widthClass: 'medium',
      isCompact: false,
      isMedium: true,
      isExpanded: false,
      isPhoneLayout: false,
      isTabletLayout: true,
      isLandscape: false,
      isTabletDevice: true,
    });
  });

  it('holds only what flips: no pixel width or height', () => {
    const formFactor = createFormFactor({widthClass: 'expanded', isLandscape: true, isTabletDevice: true});
    expect(formFactor).not.toHaveProperty('width');
    expect(formFactor).not.toHaveProperty('height');
  });

  it('selects against its own width class', () => {
    const phone = createFormFactor({widthClass: 'compact', isLandscape: false, isTabletDevice: false});
    expect(phone.select({compact: 'a', expanded: 'b'})).toBe('a');
  });
});

describe('withContainerWidth', () => {
  const window = createFormFactor({widthClass: 'expanded', isLandscape: true, isTabletDevice: true});

  it('classifies against the container rather than the window', () => {
    const sheet = withContainerWidth(window, 480);
    expect(sheet.widthClass).toBe('compact');
    expect(sheet.select({compact: 'sheet', expanded: 'window'})).toBe('sheet');
  });

  it('keeps the window orientation and device', () => {
    const sheet = withContainerWidth(window, 480);
    expect(sheet.isLandscape).toBe(true);
    expect(sheet.isTabletDevice).toBe(true);
  });

  it('can be wider than a phone', () => {
    expect(withContainerWidth(window, 700).widthClass).toBe('medium');
  });
});

describe('form factor key', () => {
  it.each(['compact', 'medium', 'expanded'] as const)('round-trips %s in both orientations', widthClass => {
    for (const isLandscape of [false, true]) {
      expect(decodeFormFactorKey(encodeFormFactorKey(widthClass, isLandscape))).toEqual({widthClass, isLandscape});
    }
  });

  it('is distinct for every class and orientation, and does not depend on pixel sizes', () => {
    const keys = new Set(
      (['compact', 'medium', 'expanded'] as const).flatMap(widthClass => [
        encodeFormFactorKey(widthClass, false),
        encodeFormFactorKey(widthClass, true),
      ]),
    );
    expect(keys.size).toBe(6);
    // Two widths in the same class are the same key, so a resize within a class is not a change.
    expect(encodeFormFactorKey(getWidthClass(700), false)).toBe(encodeFormFactorKey(getWidthClass(800), false));
  });
});
