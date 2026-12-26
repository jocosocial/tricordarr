import {
  createFormFactor,
  decodeFormFactorKey,
  encodeFormFactorKey,
  getWidthClass,
  getWindowWidthClass,
  selectByWidthClass,
  withContainerWidth,
} from '#src/Libraries/Layout/FormFactor';

describe('getWidthClass (containers)', () => {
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

describe('getWindowWidthClass', () => {
  it.each([
    [0, 'compact'],
    [600, 'compact'],
    [605, 'compact'],
    [688, 'compact'],
    [719, 'compact'],
    [720, 'medium'],
    [744, 'medium'],
    [839, 'medium'],
    [840, 'expanded'],
    [1210, 'expanded'],
  ])('classifies a %d window as %s', (width, expected) => {
    expect(getWindowWidthClass(width)).toBe(expected);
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

describe('createFormFactor on a non-tablet', () => {
  it('is compact at any width and orientation: a phone at 932 wide', () => {
    const phone = createFormFactor({widthClass: getWindowWidthClass(932), isLandscape: true, isTabletDevice: false});
    expect(phone).toMatchObject({widthClass: 'compact', isCompact: true, isExpanded: false, isTabletLayout: false});
    expect(phone.select({compact: 'phone', expanded: 'tablet'})).toBe('phone');
  });

  it('is expanded for an iPad at 932 wide', () => {
    const ipad = createFormFactor({widthClass: getWindowWidthClass(932), isLandscape: true, isTabletDevice: true});
    expect(ipad).toMatchObject({widthClass: 'expanded', isExpanded: true, isTabletLayout: true});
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

  it('can be wider than a phone on a tablet', () => {
    expect(withContainerWidth(window, 700).widthClass).toBe('medium');
  });

  it('never classifies above compact on a non-tablet', () => {
    const phone = createFormFactor({widthClass: 'expanded', isLandscape: true, isTabletDevice: false});
    expect(withContainerWidth(phone, 900).widthClass).toBe('compact');
    expect(withContainerWidth(phone, 700).isTabletLayout).toBe(false);
  });
});

describe('form factor key', () => {
  it.each(['compact', 'medium', 'expanded'] as const)('round-trips %s on a tablet in both orientations', widthClass => {
    for (const isLandscape of [false, true]) {
      expect(decodeFormFactorKey(encodeFormFactorKey(widthClass, isLandscape, true))).toEqual({
        widthClass,
        isLandscape,
        isTabletDevice: true,
      });
    }
  });

  it('is distinct for every tablet class and orientation, and does not depend on pixel sizes', () => {
    const keys = new Set(
      (['compact', 'medium', 'expanded'] as const).flatMap(widthClass => [
        encodeFormFactorKey(widthClass, false, true),
        encodeFormFactorKey(widthClass, true, true),
      ]),
    );
    expect(keys.size).toBe(6);
    // Two widths in the same class are the same key, so a resize within a class is not a change.
    expect(encodeFormFactorKey(getWindowWidthClass(730), false, true)).toBe(
      encodeFormFactorKey(getWindowWidthClass(800), false, true),
    );
  });

  it('includes the tablet flag, so a foldable unfolding changes the key', () => {
    expect(encodeFormFactorKey('expanded', true, false)).not.toBe(encodeFormFactorKey('expanded', true, true));
    expect(encodeFormFactorKey('compact', false, false)).not.toBe(encodeFormFactorKey('compact', false, true));
  });

  it('clamps a non-tablet to compact, so a phone resizing across 600dp is not a change', () => {
    expect(encodeFormFactorKey('expanded', true, false)).toBe(encodeFormFactorKey('compact', true, false));
    expect(decodeFormFactorKey(encodeFormFactorKey('medium', false, false))).toEqual({
      widthClass: 'compact',
      isLandscape: false,
      isTabletDevice: false,
    });
  });
});
