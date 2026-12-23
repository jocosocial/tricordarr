import {createFormFactor, type WidthClass} from '#src/Libraries/Layout/FormFactor';
import {
  getListPaneWidth,
  getShellLayout,
  navChromeHasBottomBar,
  navChromeHasModalDrawer,
  navChromeHasRailFooter,
  navChromeShowsTabsInDrawer,
  shouldSplitView,
} from '#src/Libraries/Layout/ShellLayout';

const layout = (widthClass: WidthClass, isTabletDevice: boolean) => getShellLayout({widthClass, isTabletDevice});
// What the form factor hands the shell: a non-tablet is always compact.
const formFactorLayout = (widthClass: WidthClass, isTabletDevice: boolean) => {
  const formFactor = createFormFactor({widthClass, isLandscape: true, isTabletDevice});
  return getShellLayout({widthClass: formFactor.widthClass, isTabletDevice});
};

describe('getShellLayout navChrome', () => {
  const chrome = (widthClass: WidthClass, isTabletDevice: boolean) => layout(widthClass, isTabletDevice).navChrome;

  it('is the bottom bar on compact, whatever the device', () => {
    expect(chrome('compact', false)).toBe('bottomBar');
    expect(chrome('compact', true)).toBe('bottomBar');
  });

  it('is the rail on medium and expanded tablet devices', () => {
    expect(chrome('medium', true)).toBe('rail');
    expect(chrome('expanded', true)).toBe('rail');
  });

  it('keeps a wide phone (landscape Pro Max) on the bottom bar', () => {
    expect(chrome('medium', false)).toBe('bottomBar');
    expect(chrome('expanded', false)).toBe('bottomBar');
  });
});

describe('navChrome predicates', () => {
  it('has a modal drawer everywhere but the rail', () => {
    expect(navChromeHasModalDrawer('bottomBar')).toBe(true);
    expect(navChromeHasModalDrawer('rail')).toBe(false);
  });

  it('has a bottom bar only on bottomBar', () => {
    expect(navChromeHasBottomBar('bottomBar')).toBe(true);
    expect(navChromeHasBottomBar('rail')).toBe(false);
  });

  it('lists the tabs in the drawer wherever the bottom bar does not show them', () => {
    expect(navChromeShowsTabsInDrawer('bottomBar')).toBe(false);
    expect(navChromeShowsTabsInDrawer('rail')).toBe(true);
  });

  it('puts the footer menus in the rail only, so the Today header keeps them elsewhere', () => {
    expect(navChromeHasRailFooter('bottomBar')).toBe(false);
    expect(navChromeHasRailFooter('rail')).toBe(true);
  });
});

describe('getShellLayout contentColumn', () => {
  it.each([
    ['compact', 'none'],
    ['medium', 'reading'],
    ['expanded', 'wide'],
  ] as const)('is %s -> %s', (widthClass, expected) => {
    expect(layout(widthClass, true).contentColumn).toBe(expected);
  });
});

describe('shouldSplitView', () => {
  it('needs 840 beside the rail on a tablet', () => {
    expect(shouldSplitView({availableWidth: 840, isTabletDevice: true})).toBe(true);
    expect(shouldSplitView({availableWidth: 839, isTabletDevice: true})).toBe(false);
  });

  it('measures the space beside the rail, so an open rail can take a landscape iPad mini back to one pane', () => {
    const window = 1133;
    expect(shouldSplitView({availableWidth: window - 56, isTabletDevice: true})).toBe(true);
    expect(shouldSplitView({availableWidth: window - 256, isTabletDevice: true})).toBe(true);
    // A 7 inch Android in landscape: two panes with the rail closed, one with it open.
    expect(shouldSplitView({availableWidth: 960 - 56, isTabletDevice: true})).toBe(true);
    expect(shouldSplitView({availableWidth: 960 - 256, isTabletDevice: true})).toBe(false);
  });

  it('is one pane in portrait on the iPad mini, the iPad and the 10 inch Android', () => {
    expect(shouldSplitView({availableWidth: 744 - 56, isTabletDevice: true})).toBe(false);
    expect(shouldSplitView({availableWidth: 820 - 56, isTabletDevice: true})).toBe(false);
    expect(shouldSplitView({availableWidth: 800 - 56, isTabletDevice: true})).toBe(false);
  });

  it('never splits a phone, however wide it is', () => {
    expect(shouldSplitView({availableWidth: 932, isTabletDevice: false})).toBe(false);
  });
});

describe('getListPaneWidth', () => {
  it.each([
    [840, 320],
    [1200, 320],
    [1320, 330],
    [1400, 350],
    [1600, 400],
    [2200, 400],
  ])('gives %s of space a list pane of %s', (availableWidth, expected) => {
    expect(getListPaneWidth(availableWidth)).toBe(expected);
  });
});

describe('shell layout from the clamped form factor', () => {
  it('keeps a phone on the bottom bar with no content column, even at expanded window width', () => {
    expect(formFactorLayout('expanded', false)).toEqual({
      navChrome: 'bottomBar',
      contentColumn: 'none',
    });
  });

  it('gives a tablet at expanded width the rail and the wide column', () => {
    expect(formFactorLayout('expanded', true)).toEqual({
      navChrome: 'rail',
      contentColumn: 'wide',
    });
  });
});
