import {getScreenBottomInset} from '#src/Libraries/Layout/BottomInset';

describe('getScreenBottomInset', () => {
  it('needs nothing above a tab bar, which covers the inset', () => {
    expect(getScreenBottomInset({navChrome: 'bottomBar', hasTabBar: true, safeAreaBottom: 34})).toEqual({
      padding: 0,
      content: 0,
    });
  });

  it('keeps the painted padding strip for a phone outside the tabs', () => {
    expect(getScreenBottomInset({navChrome: 'bottomBar', hasTabBar: false, safeAreaBottom: 34})).toEqual({
      padding: 34,
      content: 0,
    });
  });

  it.each(['drawer', 'rail'] as const)('hands the inset to the content on the %s chrome', navChrome => {
    expect(getScreenBottomInset({navChrome, hasTabBar: false, safeAreaBottom: 20})).toEqual({padding: 0, content: 20});
  });

  it('is zero without a safe-area inset', () => {
    expect(getScreenBottomInset({navChrome: 'drawer', hasTabBar: false, safeAreaBottom: 0})).toEqual({
      padding: 0,
      content: 0,
    });
  });
});
