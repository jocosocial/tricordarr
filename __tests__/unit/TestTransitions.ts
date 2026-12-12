import {
  forSlideFade,
  getSlideDistance,
  getTabletPushOptions,
  TABLET_PUSH_ANIMATION,
} from '#src/Libraries/Layout/Transitions';

describe('TABLET_PUSH_ANIMATION', () => {
  it('is the slide and fade', () => {
    expect(TABLET_PUSH_ANIMATION).toBe('slideFade');
  });
});

describe('getSlideDistance', () => {
  it('stays subtle: 60 to 80pt whatever the width', () => {
    expect(getSlideDistance(400)).toBe(60);
    expect(getSlideDistance(834)).toBeCloseTo(66.72);
    expect(getSlideDistance(1366)).toBe(80);
  });
});

describe('getTabletPushOptions', () => {
  it('leaves phones on the platform default animation', () => {
    expect(getTabletPushOptions('bottomBar', 'slideFade')).toEqual({});
    expect(getTabletPushOptions('bottomBar', 'none')).toEqual({});
  });

  it('gives the rail chrome the slide and fade', () => {
    const options = getTabletPushOptions('rail', 'slideFade');
    expect(options.cardStyleInterpolator).toBe(forSlideFade);
    expect(options.transitionSpec?.open.animation).toBe('timing');
    expect(options.transitionSpec?.close.animation).toBe('timing');
    expect(options.animation).toBeUndefined();
  });

  it('turns the rail chrome animation off for none', () => {
    expect(getTabletPushOptions('rail', 'none')).toEqual({animation: 'none'});
  });

  it('follows TABLET_PUSH_ANIMATION by default', () => {
    expect(getTabletPushOptions('rail')).toEqual(getTabletPushOptions('rail', TABLET_PUSH_ANIMATION));
  });
});
