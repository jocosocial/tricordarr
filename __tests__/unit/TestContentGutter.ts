import {getLeftGutterWidth, GUTTER_TAP_SLOP, isLeftGutterTap, isTapMovement} from '#src/Libraries/Layout/ContentGutter';

describe('getLeftGutterWidth', () => {
  it('is half the leftover width beside a capped column', () => {
    expect(getLeftGutterWidth({containerWidth: 1000, columnMaxWidth: 640})).toBe(180);
  });

  it('is zero when the column fills the container', () => {
    expect(getLeftGutterWidth({containerWidth: 640, columnMaxWidth: 640})).toBe(0);
    expect(getLeftGutterWidth({containerWidth: 500, columnMaxWidth: 640})).toBe(0);
  });

  it('is zero when the column has no cap', () => {
    expect(getLeftGutterWidth({containerWidth: 1000, columnMaxWidth: undefined})).toBe(0);
  });
});

describe('isLeftGutterTap', () => {
  const inputs = {containerWidth: 1000, columnMaxWidth: 640};

  it('is true inside the left gutter', () => {
    expect(isLeftGutterTap({...inputs, x: 0})).toBe(true);
    expect(isLeftGutterTap({...inputs, x: 179})).toBe(true);
  });

  it('is false on the column and in the right gutter', () => {
    expect(isLeftGutterTap({...inputs, x: 180})).toBe(false);
    expect(isLeftGutterTap({...inputs, x: 500})).toBe(false);
    expect(isLeftGutterTap({...inputs, x: 900})).toBe(false);
  });

  it('is false outside the container', () => {
    expect(isLeftGutterTap({...inputs, x: -1})).toBe(false);
  });

  it('is false when there is no gutter', () => {
    expect(isLeftGutterTap({containerWidth: 600, columnMaxWidth: 640, x: 10})).toBe(false);
    expect(isLeftGutterTap({containerWidth: 1000, columnMaxWidth: undefined, x: 10})).toBe(false);
  });
});

describe('isTapMovement', () => {
  it('allows movement within the slop', () => {
    expect(isTapMovement({dx: GUTTER_TAP_SLOP, dy: -GUTTER_TAP_SLOP})).toBe(true);
  });

  it('rejects a drag in either axis', () => {
    expect(isTapMovement({dx: GUTTER_TAP_SLOP + 1, dy: 0})).toBe(false);
    expect(isTapMovement({dx: 0, dy: -(GUTTER_TAP_SLOP + 1)})).toBe(false);
  });
});
