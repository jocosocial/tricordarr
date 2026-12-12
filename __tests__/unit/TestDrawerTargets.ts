import {buildDrawerSections, type DrawerSectionInputs} from '#src/Libraries/Drawer/DrawerSections';
import {DRAWER_TARGETS, drawerTargetMatchesRoot} from '#src/Libraries/Drawer/DrawerTargets';
import {parseDeepLinkUrl} from '#src/Libraries/RouteDefinitions';
import {appLinkPrefix} from '#src/Libraries/UrlParser';

const everyRole: DrawerSectionInputs = {
  navChrome: 'rail',
  tabs: [],
  hasVerified: true,
  hasTwitarrTeam: true,
  hasModerator: true,
  hasShutternaut: true,
  hasShutternautManager: true,
  hasAccountManager: true,
  hasHuntManager: true,
  hasPerformerSelfEditor: true,
  canAccessCommunitySupport: true,
  username: 'sam',
  communitySupportBadge: 0,
  moderatorBadge: 0,
  serverAdminBadge: 0,
};

const items = (inputs: Partial<DrawerSectionInputs> = {}) =>
  buildDrawerSections({...everyRole, ...inputs}).flatMap(section => section.items);
const destinations = (inputs: Partial<DrawerSectionInputs> = {}) =>
  items(inputs).filter(item => item.kind === 'destination');

describe('drawer targets', () => {
  it('gives every in-app destination a More tab target, for a fully privileged user', () => {
    const rows = destinations();
    expect(rows.length).toBeGreaterThan(20);
    for (const item of rows) {
      expect(item.target).toBeDefined();
    }
  });

  it('has a row for every target, so none is dead', () => {
    const keys = new Set(items().map(item => item.key));
    for (const key of Object.keys(DRAWER_TARGETS)) {
      expect(keys.has(key)).toBe(true);
    }
  });

  it('gives Lighter, the Twitarr Web UI and the tabs no target', () => {
    const other = items().filter(item => item.kind !== 'destination');
    expect(other.length).toBeGreaterThan(0);
    for (const item of other) {
      expect(item.target).toBeUndefined();
    }
  });

  it('opens the same screen the deep link does', () => {
    // Settings is a nested stack: its link lands on the screen inside it, its target is the stack's own route.
    const nestedStacks: Record<string, string> = {settings: 'MainSettingsScreen'};
    const screens = (resolve: (item: ReturnType<typeof destinations>[number]) => string | undefined) =>
      destinations().map(item => ({key: item.key, screen: resolve(item)}));
    const linked = screens(
      item => nestedStacks[item.key] ?? parseDeepLinkUrl(item.url!.replace(appLinkPrefix, ''))?.screen,
    );
    const targeted = screens(item => item.target?.name);
    expect(targeted).toEqual(linked);
  });

  it('can tell every row from every other one by its target', () => {
    const rows = destinations();
    for (const row of rows) {
      const matching = rows.filter(other => drawerTargetMatchesRoot(other.target, row.target));
      expect(matching.map(other => other.key)).toEqual([row.key]);
    }
  });
});

describe('drawerTargetMatchesRoot', () => {
  it('needs the same route', () => {
    expect(drawerTargetMatchesRoot({name: 'FaqScreen'}, {name: 'FaqScreen'})).toBe(true);
    expect(drawerTargetMatchesRoot({name: 'FaqScreen'}, {name: 'MainConductScreen'})).toBe(false);
  });

  it('needs the params the target defines, and ignores the rest of the root params', () => {
    const favorites = {name: 'UsersListScreen' as const, params: {mode: 'favorite'}};
    expect(drawerTargetMatchesRoot(favorites, {name: 'UsersListScreen', params: {mode: 'favorite'}})).toBe(true);
    expect(drawerTargetMatchesRoot(favorites, {name: 'UsersListScreen', params: {mode: 'block'}})).toBe(false);
    expect(drawerTargetMatchesRoot(favorites, {name: 'UsersListScreen'})).toBe(false);
    expect(
      drawerTargetMatchesRoot({name: 'PhotostreamScreen'}, {name: 'PhotostreamScreen', params: {scrollToTopIntent: 1}}),
    ).toBe(true);
  });

  it('never matches a missing target or root', () => {
    expect(drawerTargetMatchesRoot(undefined, {name: 'FaqScreen'})).toBe(false);
    expect(drawerTargetMatchesRoot({name: 'FaqScreen'}, undefined)).toBe(false);
  });
});

describe('drawer rows active in the More tab', () => {
  const active = (moreRoot: DrawerSectionInputs['moreRoot']) =>
    items({moreRoot})
      .filter(item => item.active)
      .map(item => item.key);

  it('draws no destination active when the More tab is not focused', () => {
    expect(active(undefined)).toEqual([]);
  });

  it('draws only the row whose target is the More stack root', () => {
    expect(active({name: 'PerformerListScreen'})).toEqual(['performers']);
    expect(active({name: 'PerformerSelfScreen'})).toEqual(['performerSelf']);
    expect(active({name: 'HuntListScreen'})).toEqual(['hunts']);
    expect(active({name: 'HuntManageScreen'})).toEqual(['huntManage']);
    expect(active({name: 'UserSelfProfileScreen'})).toEqual(['profile']);
    expect(active({name: 'MainSettingsScreen'})).toEqual(['settings']);
  });

  it('tells Favorite Users from the same screen in another mode', () => {
    expect(active({name: 'UsersListScreen', params: {mode: 'favorite'}})).toEqual(['favorites']);
    expect(active({name: 'UsersListScreen', params: {mode: 'mute'}})).toEqual([]);
  });
});
