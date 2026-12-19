import {isTabletDevice} from '#src/Libraries/Layout/TabletDevice';

const ios = (isIPad: boolean, screenWidth = 400, screenHeight = 900) =>
  isTabletDevice({os: 'ios', isIPad, screenWidth, screenHeight});
const android = (screenWidth: number, screenHeight: number) =>
  isTabletDevice({os: 'android', isIPad: false, screenWidth, screenHeight});

describe('isTabletDevice', () => {
  it('follows the iPad idiom on iOS, whatever the screen size', () => {
    expect(ios(true)).toBe(true);
    expect(ios(false, 932, 430)).toBe(false);
  });

  it('is a tablet on Android when the smallest screen side is 600dp or more', () => {
    expect(android(600, 960)).toBe(true);
    expect(android(960, 600)).toBe(true);
    expect(android(800, 1280)).toBe(true);
  });

  it('is a phone on Android below 600dp, in either orientation', () => {
    expect(android(400, 900)).toBe(false);
    expect(android(900, 400)).toBe(false);
    expect(android(599, 1200)).toBe(false);
  });

  it('flips for a foldable as it unfolds and folds', () => {
    const folded = android(360, 800);
    const unfolded = android(840, 740);
    expect(folded).toBe(false);
    expect(unfolded).toBe(true);
    expect(android(360, 800)).toBe(false);
  });
});
