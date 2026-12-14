import {getActionFromState, getStateFromPath} from '@react-navigation/core';

import {
  DESTINATION_CHILD_SCREENS,
  DESTINATION_KEYS,
  DESTINATION_SCREENS,
  getDestinationForTab,
  getDestinationStacksToReset,
  getDestinationTabName,
  getDestinationTabStatus,
  getDestinationTapAction,
  getFocusedDestination,
  type TabStateLike,
} from '#src/Libraries/Drawer/Destinations';
import {buildDrawerSections, type DrawerSectionInputs} from '#src/Libraries/Drawer/DrawerSections';
import {navigationLinking} from '#src/Libraries/Linking';
import {appLinkPrefix} from '#src/Libraries/UrlParser';
import type {RouteSpec} from '#src/Navigation/RouteTable/RouteSpec';
import {ROUTES} from '#src/Navigation/RouteTable/RouteTable';
import type {ScreenName} from '#src/Navigation/RouteTable/RouteTypes';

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
const destinationRows = () => items().filter(item => item.kind === 'destination');

interface LinkState {
  routes: {name: string; params?: object; state?: LinkState}[];
}
const resolve = (path: string) =>
  getStateFromPath(path.replace(appLinkPrefix, ''), navigationLinking.config) as LinkState | undefined;

describe('destination table', () => {
  it('gives every route name to at most one destination', () => {
    const screens = Object.values(DESTINATION_SCREENS);
    expect(new Set(screens).size).toBe(screens.length);
  });

  it('round-trips a destination through its tab name', () => {
    expect(getDestinationTabName('photostream')).toBe('PhotostreamDestination');
    expect(getDestinationTabName('codeOfConduct')).toBe('CodeOfConductDestination');
    for (const key of DESTINATION_KEYS) {
      expect(getDestinationForTab(getDestinationTabName(key))).toBe(key);
    }
  });

  it('knows the five main tabs are not destinations', () => {
    expect(getDestinationForTab('HomeTab')).toBeUndefined();
    expect(getDestinationForTab('ForumsTab')).toBeUndefined();
    expect(getDestinationForTab(undefined)).toBeUndefined();
  });
});

describe('drawer rows', () => {
  it('gives every in-app destination row its destination, for a fully privileged user', () => {
    const rows = destinationRows();
    expect(rows.length).toBeGreaterThan(20);
    for (const item of rows) {
      expect(item.destination).toBe(item.key);
    }
  });

  it('has a row for every destination, so no tab is dead', () => {
    const keys = new Set(items().map(item => item.key));
    for (const key of DESTINATION_KEYS) {
      expect(keys.has(key)).toBe(true);
    }
  });

  it('gives Lighter, the Twitarr Web UI and the tabs no destination', () => {
    const other = items().filter(item => item.kind !== 'destination');
    expect(other.length).toBeGreaterThan(0);
    for (const item of other) {
      expect(item.destination).toBeUndefined();
    }
  });

  it('draws only the focused destination active', () => {
    const active = (activeDestination: DrawerSectionInputs['activeDestination']) =>
      items({activeDestination})
        .filter(item => item.active)
        .map(item => item.key);
    expect(active(undefined)).toEqual([]);
    expect(active('favorites')).toEqual(['favorites']);
    expect(active('performerSelf')).toEqual(['performerSelf']);
    expect(active('settings')).toEqual(['settings']);
  });
});

describe('deep links', () => {
  it("resolves every row's link into its destination tab, with the destination at the root", () => {
    for (const row of destinationRows()) {
      const content = resolve(row.url!)?.routes[0];
      expect(content?.name).toBe('RootContentScreen');
      const tab = content?.state?.routes[0];
      expect({key: row.key, tab: tab?.name}).toEqual({key: row.key, tab: getDestinationTabName(row.destination!)});
      expect(tab?.state?.routes.map(route => route.name)).toEqual([DESTINATION_SCREENS[row.destination!]]);
    }
  });

  it('keeps the params a destination link carries', () => {
    const tab = resolve('/quartermaster?mine=true')?.routes[0].state?.routes[0];
    expect(tab?.name).toBe('QuartermasterDestination');
    expect(tab?.state?.routes[0].params).toEqual({mine: true});
  });

  it('resolves a settings sub-page into the Settings tab', () => {
    const tab = resolve('/settings/pushnotifications')?.routes[0].state?.routes[0];
    expect(tab?.name).toBe('SettingsDestination');
    expect(tab?.state?.routes[0].state?.routes.map(route => route.name)).toEqual(['PushNotificationSettingsScreen']);
  });

  it.each([
    ['/boardgames/guide', 'BoardgamesDestination', 'BoardgameListScreen', 'BoardgameRecommendScreen'],
    [
      '/boardgames/00000000-0000-0000-0000-000000000000/expansions',
      'BoardgamesDestination',
      'BoardgameListScreen',
      'BoardgameExpansionsScreen',
    ],
    ['/karaoke/search', 'KaraokeDestination', 'KaraokePerformanceListScreen', 'KaraokeSearchScreen'],
    [
      '/quartermaster/00000000-0000-0000-0000-000000000000',
      'QuartermasterDestination',
      'QuartermasterListScreen',
      'QuartermasterItemScreen',
    ],
    ['/quartermaster/create', 'QuartermasterDestination', 'QuartermasterListScreen', 'QuartermasterCreateScreen'],
    [
      '/performer/00000000-0000-0000-0000-000000000000',
      'PerformersDestination',
      'PerformerListScreen',
      'PerformerScreen',
    ],
    ['/hunt/00000000-0000-0000-0000-000000000000', 'HuntsDestination', 'HuntListScreen', 'HuntScreen'],
    [
      '/communitysupport/reports',
      'CommunitySupportDestination',
      'CommunitySupportHomeScreen',
      'CommunitySupportReportsScreen',
    ],
    ['/moderator/log', 'ModeratorDestination', 'ModeratorHomeScreen', 'ModeratorLogScreen'],
    ['/blocks', 'DirectoryDestination', 'UserDirectoryScreen', 'UsersListScreen'],
    ['/profile/edit', 'ProfileDestination', 'UserSelfProfileScreen', 'EditUserProfileScreen'],
  ])('opens %s in its destination tab with the root beneath it', (path, tabName, rootName, childName) => {
    const tab = resolve(path)?.routes[0].state?.routes[0];
    expect(tab?.name).toBe(tabName);
    expect(tab?.state?.routes.map(route => route.name)).toEqual([rootName, childName]);
  });

  it('keeps links to specific content on the Today tab', () => {
    const tab = resolve('/user/00000000-0000-0000-0000-000000000000')?.routes[0].state?.routes[0];
    expect(tab?.name).toBe('HomeTab');
  });

  it('pops a warm link back to the destination root instead of pushing it again', () => {
    const state = resolve('/photostream');
    const action = getActionFromState(state as Parameters<typeof getActionFromState>[0], navigationLinking.config);
    const tabParams = (action?.payload as {params?: {screen?: string; params?: {pop?: boolean; screen?: string}}})
      ?.params;
    expect(tabParams?.screen).toBe('PhotostreamDestination');
    expect(tabParams?.params?.screen).toBe('PhotostreamScreen');
    expect(tabParams?.params?.pop).toBe(true);
  });

  it('builds every destination tab config from the route table: the root first, then what the destination pushes', () => {
    const tabs = (navigationLinking.config?.screens.RootContentScreen as {screens: Record<string, any>}).screens;
    for (const key of DESTINATION_KEYS) {
      const config = tabs[getDestinationTabName(key)];
      const root = DESTINATION_SCREENS[key] as string;
      expect(config.initialRouteName).toBe(root);
      expect(Object.keys(config.screens)[0]).toBe(root);
      const linkable = (DESTINATION_CHILD_SCREENS[key] ?? []).filter(
        child => (ROUTES[child as ScreenName] as RouteSpec).path,
      );
      expect(Object.keys(config.screens)).toEqual(expect.arrayContaining(linkable));
    }
  });

  it('keeps a child screen off the Today tab', () => {
    const tabs = (navigationLinking.config?.screens.RootContentScreen as {screens: Record<string, any>}).screens;
    const children = Object.values(DESTINATION_CHILD_SCREENS).flat() as string[];
    expect(Object.keys(tabs.HomeTab.screens).filter(screen => children.includes(screen))).toEqual([]);
  });

  it('never gives one child screen to two destinations', () => {
    const children = Object.values(DESTINATION_CHILD_SCREENS).flat();
    expect(new Set(children).size).toBe(children.length);
    expect(children.filter(child => (Object.values(DESTINATION_SCREENS) as string[]).includes(child))).toEqual([]);
  });
});

const tabs = (focused: string, photostream?: Partial<TabStateLike['routes'][number]>): TabStateLike => {
  const routes = [
    {key: 'home-1', name: 'HomeTab'},
    {key: 'forums-1', name: 'ForumsTab'},
    {key: 'photostream-1', name: 'PhotostreamDestination', ...photostream},
    {key: 'settings-1', name: 'SettingsDestination'},
  ];
  return {index: routes.findIndex(route => route.name === focused), routes};
};

const stack = (names: string[]) => ({
  key: 'photostream-stack',
  index: names.length - 1,
  routes: names.map((name, i) => ({key: `${name}-${i}`, name})),
});

describe('getFocusedDestination', () => {
  it('names the destination whose tab is focused', () => {
    expect(getFocusedDestination(tabs('PhotostreamDestination'))).toBe('photostream');
    expect(getFocusedDestination(tabs('SettingsDestination'))).toBe('settings');
  });

  it('is undefined on a main tab or before the tabs exist', () => {
    expect(getFocusedDestination(tabs('ForumsTab'))).toBeUndefined();
    expect(getFocusedDestination(undefined)).toBeUndefined();
  });
});

describe('getDestinationTabStatus and getDestinationTapAction', () => {
  it('has nothing to say without the tab', () => {
    expect(getDestinationTabStatus(undefined, 'photostream')).toEqual({focused: false, atRoot: true});
  });

  it('switches to the tab, keeping its history, from elsewhere', () => {
    const status = getDestinationTabStatus(
      tabs('HomeTab', {state: stack(['PhotostreamScreen', 'UserProfileScreen'])}),
      'photostream',
    );
    expect(status).toEqual({
      routeKey: 'photostream-1',
      stackKey: 'photostream-stack',
      rootKey: 'PhotostreamScreen-0',
      focused: false,
      atRoot: false,
    });
    expect(getDestinationTapAction(status)).toBe('navigate');
  });

  it('opens a tab that has never mounted', () => {
    const status = getDestinationTabStatus(tabs('HomeTab'), 'photostream');
    expect(status.stackKey).toBeUndefined();
    expect(getDestinationTapAction(status)).toBe('navigate');
  });

  it('pops to the root when focused and deep, and scrolls to top when focused at the root', () => {
    const deep = getDestinationTabStatus(
      tabs('PhotostreamDestination', {state: stack(['PhotostreamScreen', 'UserProfileScreen'])}),
      'photostream',
    );
    expect(getDestinationTapAction(deep)).toBe('popToTop');
    const root = getDestinationTabStatus(
      tabs('PhotostreamDestination', {state: stack(['PhotostreamScreen'])}),
      'photostream',
    );
    expect(getDestinationTapAction(root)).toBe('scrollToTop');
  });
});

describe('getDestinationStacksToReset', () => {
  const makeStack = (key: string, depth: number, nested?: {key: string; depth: number}) => ({
    key,
    index: depth - 1,
    routes: Array.from({length: depth}, (_, i) => ({
      name: `Screen${i}`,
      state:
        i === 0 && nested
          ? {key: nested.key, index: nested.depth - 1, routes: Array.from({length: nested.depth}, () => ({name: 'S'}))}
          : undefined,
    })),
  });

  it('lists deep destination stacks, the focused one included, and a deep stack nested in a root', () => {
    const state: TabStateLike = {
      index: 5,
      routes: [
        {key: 'home', name: 'HomeTab'},
        {key: 'a', name: 'PhotostreamDestination', state: makeStack('photo', 2)},
        {key: 'b', name: 'DirectoryDestination', state: makeStack('dir', 1)},
        {key: 'c', name: 'SettingsDestination', state: makeStack('settings', 1, {key: 'settingsInner', depth: 3})},
        {key: 'd', name: 'ForumsTab', state: makeStack('forums', 4)},
        {key: 'e', name: 'HelpDestination', state: makeStack('help', 2)},
      ],
    };
    expect(getDestinationStacksToReset(state)).toEqual(['photo', 'settingsInner', 'help']);
  });

  it('is empty when nothing has gone deeper', () => {
    expect(getDestinationStacksToReset(undefined)).toEqual([]);
  });
});
