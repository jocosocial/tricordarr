import type {WidthClass} from '#src/Libraries/Layout/FormFactor';
import {
  getShellLayout,
  navChromeAllowsDrawerSwipe,
  navChromeHasBottomBar,
  navChromeHasModalDrawer,
  navChromeHasRailFooter,
  navChromeShowsTabsInDrawer,
  navChromeUsesMoreTab,
  TABLET_NAV_CHROME,
} from '#src/Libraries/Layout/ShellLayout';

const layout = (widthClass: WidthClass, isTabletDevice: boolean) => getShellLayout({widthClass, isTabletDevice});

describe('TABLET_NAV_CHROME', () => {
  it('is the docked rail', () => {
    expect(TABLET_NAV_CHROME).toBe('rail');
  });
});

describe.each(['drawer', 'rail'] as const)('getShellLayout navChrome with tablet chrome %s', tabletNavChrome => {
  const chrome = (widthClass: WidthClass, isTabletDevice: boolean) =>
    getShellLayout({widthClass, isTabletDevice, tabletNavChrome}).navChrome;

  it('is the bottom bar on compact, whatever the device', () => {
    expect(chrome('compact', false)).toBe('bottomBar');
    expect(chrome('compact', true)).toBe('bottomBar');
  });

  it(`is ${tabletNavChrome} on medium and expanded tablet devices`, () => {
    expect(chrome('medium', true)).toBe(tabletNavChrome);
    expect(chrome('expanded', true)).toBe(tabletNavChrome);
  });

  it('keeps a wide phone (landscape Pro Max) on the bottom bar', () => {
    expect(chrome('medium', false)).toBe('bottomBar');
    expect(chrome('expanded', false)).toBe('bottomBar');
  });
});

describe('getShellLayout navChrome default', () => {
  it('follows TABLET_NAV_CHROME when no chrome is passed', () => {
    expect(layout('medium', true).navChrome).toBe(TABLET_NAV_CHROME);
    expect(layout('compact', true).navChrome).toBe('bottomBar');
  });
});

describe('navChrome predicates', () => {
  it('has a modal drawer everywhere but the rail', () => {
    expect(navChromeHasModalDrawer('bottomBar')).toBe(true);
    expect(navChromeHasModalDrawer('drawer')).toBe(true);
    expect(navChromeHasModalDrawer('rail')).toBe(false);
  });

  it('has a bottom bar only on bottomBar', () => {
    expect(navChromeHasBottomBar('bottomBar')).toBe(true);
    expect(navChromeHasBottomBar('drawer')).toBe(false);
    expect(navChromeHasBottomBar('rail')).toBe(false);
  });

  it('lists the tabs in the drawer wherever the bottom bar does not show them', () => {
    expect(navChromeShowsTabsInDrawer('bottomBar')).toBe(false);
    expect(navChromeShowsTabsInDrawer('drawer')).toBe(true);
    expect(navChromeShowsTabsInDrawer('rail')).toBe(true);
  });

  it('opens drawer destinations in the More tab on the tablet chromes, and keeps the push on compact', () => {
    expect(navChromeUsesMoreTab('bottomBar')).toBe(false);
    expect(navChromeUsesMoreTab('drawer')).toBe(true);
    expect(navChromeUsesMoreTab('rail')).toBe(true);
  });

  it('puts the footer menus in the rail only, so the Today header keeps them elsewhere', () => {
    expect(navChromeHasRailFooter('bottomBar')).toBe(false);
    expect(navChromeHasRailFooter('drawer')).toBe(false);
    expect(navChromeHasRailFooter('rail')).toBe(true);
  });

  it('allows the drawer edge swipe only on the drawer chrome', () => {
    expect(navChromeAllowsDrawerSwipe('bottomBar')).toBe(false);
    expect(navChromeAllowsDrawerSwipe('drawer')).toBe(true);
    expect(navChromeAllowsDrawerSwipe('rail')).toBe(false);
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

describe('getShellLayout supportsSplitView', () => {
  it('needs an expanded tablet device', () => {
    expect(layout('expanded', true).supportsSplitView).toBe(true);
    expect(layout('expanded', false).supportsSplitView).toBe(false);
    expect(layout('medium', true).supportsSplitView).toBe(false);
  });
});
