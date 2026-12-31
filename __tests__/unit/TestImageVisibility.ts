import {isRectInView} from '#src/Libraries/ImageVisibility';

const screen = {x: 0, y: 0, width: 400, height: 800};
const gallery = {x: 60, y: 200, width: 320, height: 200};

describe('isRectInView', () => {
  it('sees an image that is partly scrolled off', () => {
    expect(isRectInView({x: 214, y: 200, width: 240, height: 200}, [screen, gallery])).toBe(true);
  });

  it('loses an image scrolled off the screen', () => {
    expect(isRectInView({x: 60, y: -200, width: 320, height: 200}, [screen])).toBe(false);
  });

  it('loses an image swiped out of its gallery while still on the screen', () => {
    expect(isRectInView({x: 0, y: 200, width: 60, height: 200}, [screen, gallery])).toBe(false);
  });

  it('loses an image that is not laid out', () => {
    expect(isRectInView(undefined, [screen])).toBe(false);
    expect(isRectInView({x: 0, y: 0, width: 0, height: 0}, [screen])).toBe(false);
  });

  it('ignores a clip that could not be measured', () => {
    expect(isRectInView({x: 0, y: 0, width: 10, height: 10}, [screen, undefined])).toBe(true);
  });
});
