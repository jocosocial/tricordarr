import {isDrawerSwipeEnabled, isModalDrawerOpen, isNavStateAtStackRoot} from '#src/Libraries/Drawer/DrawerSwipe';

describe('isModalDrawerOpen', () => {
  it('opens on the chromes that have a modal drawer', () => {
    expect(isModalDrawerOpen({drawerOpen: true, navChrome: 'bottomBar'})).toBe(true);
    expect(isModalDrawerOpen({drawerOpen: true, navChrome: 'drawer'})).toBe(true);
  });

  it('never opens on the rail, so a chrome flip closes a drawer that was open', () => {
    expect(isModalDrawerOpen({drawerOpen: true, navChrome: 'rail'})).toBe(false);
  });

  it('stays closed when not asked to open', () => {
    expect(isModalDrawerOpen({drawerOpen: false, navChrome: 'drawer'})).toBe(false);
  });
});

describe('isDrawerSwipeEnabled', () => {
  it('is on for the drawer chrome at a stack root', () => {
    expect(isDrawerSwipeEnabled({navChrome: 'drawer', atStackRoot: true})).toBe(true);
  });

  it('stands down where a stack back gesture owns the edge', () => {
    expect(isDrawerSwipeEnabled({navChrome: 'drawer', atStackRoot: false})).toBe(false);
  });

  it('is never on for the rail, and stays off for the bottom bar', () => {
    expect(isDrawerSwipeEnabled({navChrome: 'rail', atStackRoot: true})).toBe(false);
    expect(isDrawerSwipeEnabled({navChrome: 'bottomBar', atStackRoot: true})).toBe(false);
  });
});

describe('isNavStateAtStackRoot', () => {
  it('is at root with no state yet', () => {
    expect(isNavStateAtStackRoot(undefined)).toBe(true);
  });

  it('walks the focused path: root stack, tabs, a tab stack', () => {
    const state = (stackIndex: number) => ({
      type: 'stack',
      index: 0,
      routes: [
        {
          state: {
            type: 'tab',
            index: 2,
            routes: [{}, {}, {state: {type: 'stack', index: stackIndex, routes: [{}, {}]}}],
          },
        },
      ],
    });
    expect(isNavStateAtStackRoot(state(0))).toBe(true);
    expect(isNavStateAtStackRoot(state(1))).toBe(false);
  });

  it('is not at root when the root stack has another screen on it (setup over the app)', () => {
    expect(isNavStateAtStackRoot({type: 'stack', index: 1, routes: [{}, {}]})).toBe(false);
  });

  it('ignores the tab index, since a non-first tab is still at its stack root', () => {
    expect(isNavStateAtStackRoot({type: 'tab', index: 3, routes: [{}, {}, {}, {}]})).toBe(true);
  });
});
