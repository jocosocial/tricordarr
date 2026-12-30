jest.mock('#src/Libraries/Logger', () => ({
  createLogger: () => ({debug: jest.fn(), info: jest.fn(), warn: jest.fn(), error: jest.fn()}),
}));
import {readFileSync} from 'fs';
import {join} from 'path';

import {findFocusedRoute, getPathFromState, getStateFromPath, type NavigationState} from '@react-navigation/native';

import {resolveInAppLink} from '#src/Libraries/InAppLink';
import {navigationLinking} from '#src/Libraries/Linking';
import {getLinkAccountID, stripLinkAccount} from '#src/Libraries/Notifications/AccountLink';
import {type PathPlan, planPath} from '#src/Libraries/OpenPath';
import {allRoutes, isInternalScreen} from '#src/Libraries/RouteDefinitions';
import {extractPathFromTricordarrUrl, extractPathFromWebUrl} from '#src/Libraries/UrlParser';

/** A row of specs/LinkTable.json: a URL and what it opens. */
interface LinkRow {
  /** The URL as it arrives: `tricordarr://<path>` from in-app links and notifications, or an https universal link. */
  url: string;
  /**
   * The route directly under the root stack that the link opens: a tab or drawer destination of RootContentScreen
   * (`ForumsTab`, `QuartermasterDestination`), or a root-level route (`OobeStackNavigator`, `LighterScreen`).
   * Absent when the URL matches nothing.
   */
  tab?: string;
  /** Route names in that tab's stack, bottom first. The last one is `screen`. */
  stack: string[];
  /** The focused screen. `SiteUILinkScreen` is the web view that unmatched URLs fall through to. */
  screen?: string;
  /** Params of the focused screen, as the screen receives them (parsed, with the account marker removed). */
  params?: Record<string, unknown>;
  /**
   * What tapping the link inside the app does, from `planPath` (`OpenPath.ts`) with no current stack known: `push`
   * pushes `screen` onto the current stack; `destination` and `tab` switch to that tab (a drawer destination's root, a
   * main tab's root, neither with params); `linking` hands the URL to the linking config, which opens the tab above;
   * `none` opens nothing.
   */
  tap: 'push' | 'destination' | 'tab' | 'linking' | 'none';
  /** The account a notification link is addressed to (`?account=`). It picks the session and is not a param. */
  account?: string;
  note?: string;
  /** Why the current behavior looks wrong. The row records what happens today, not what should. */
  knownIssue?: string;
}

const UUID = 'B13F1F2C-6CAC-4A33-A0AC-A19873EF5A12';

const linkTable: LinkRow[] = JSON.parse(
  readFileSync(join(__dirname, '..', '..', 'specs', 'LinkTable.json'), 'utf8'),
).rows;

type LooseState = Pick<NavigationState, 'index' | 'routes'> & {routes: {name: string; state?: LooseState}[]};

/** The path of a table URL, as React Navigation receives it once the scheme or host is stripped. */
const pathOf = (url: string): string =>
  url.startsWith('https://') ? extractPathFromWebUrl(url) : (extractPathFromTricordarrUrl(url) as string);

/** The table's name for what a plan does. */
const TAP_OF_PLAN: Record<PathPlan['kind'], LinkRow['tap']> = {
  stack: 'push',
  link: 'linking',
  destination: 'destination',
  tab: 'tab',
  none: 'none',
};
const tapOf = (plan: PathPlan): LinkRow['tap'] => TAP_OF_PLAN[plan.kind];

/** The route a navigator state has focused at its own level. */
const focusedChild = (state: LooseState) => state.routes[state.index ?? state.routes.length - 1];

/**
 * Resolve a table URL the way NavigationProvider does: the account marker is removed first, then the linking config
 * turns the path into a state. Returns the row's expected fields as the config gives them today.
 */
const resolveRow = (url: string): Omit<LinkRow, 'url' | 'tap' | 'account' | 'note' | 'knownIssue'> => {
  const state = getStateFromPath('/' + stripLinkAccount(pathOf(url)), navigationLinking.config) as
    LooseState | undefined;
  if (!state) {
    return {stack: []};
  }
  const names = (s: LooseState) => s.routes.map(route => route.name);
  const root = focusedChild(state);
  const result: ReturnType<typeof resolveRow> = {tab: root.name, stack: []};
  if (root.state) {
    if (root.name === 'RootContentScreen') {
      const tab = focusedChild(root.state);
      result.tab = tab.name;
      if (tab.state) {
        result.stack = names(tab.state);
      }
    } else {
      result.stack = names(root.state);
    }
  }
  const focused = findFocusedRoute(state);
  result.screen = focused?.name;
  if (focused?.params && Object.keys(focused.params).length > 0) {
    result.params = focused.params as Record<string, unknown>;
  }
  return result;
};

/** Every screen name the linking config can open, nested configs included. */
const configuredScreens = (screens: Record<string, unknown>): string[] =>
  Object.entries(screens).flatMap(([name, value]) => {
    const nested = (value as {screens?: Record<string, unknown>} | string).hasOwnProperty('screens')
      ? configuredScreens((value as {screens: Record<string, unknown>}).screens)
      : [];
    return [name, ...nested];
  });

describe('link table', () => {
  it('has one row per URL', () => {
    const urls = linkTable.map(row => row.url);
    expect(urls.filter((url, index) => urls.indexOf(url) !== index)).toEqual([]);
  });

  it.each(linkTable.map(row => [row.url, row] as const))('%s opens what the table says', (_url, row) => {
    const {tab, stack, inner, screen, params} = resolveRow(row.url);
    expect({tab, stack, inner, screen, params}).toEqual({
      tab: row.tab,
      stack: row.stack,
      inner: row.inner,
      screen: row.screen,
      params: row.params,
    });
  });

  it.each(linkTable.map(row => [row.url, row] as const))('%s is handled in the app as the table says', (_url, row) => {
    const resolved = resolveInAppLink(pathOf(row.url));
    expect(resolved?.screen).toBe(row.screen);
    expect(resolved?.params).toEqual(row.params);
    expect(tapOf(planPath(pathOf(row.url)))).toBe(row.tap);
  });

  it.each(linkTable.map(row => [row.url, row] as const))('%s names the account the table says', (_url, row) => {
    expect(getLinkAccountID(row.url)).toBe(row.account);
  });

  it('lets every URL through the static link filter', () => {
    expect(linkTable.filter(row => navigationLinking.filter && !navigationLinking.filter(row.url))).toEqual([]);
  });

  it('has a row that opens every route in allRoutes', () => {
    const covered = new Set(linkTable.map(row => row.screen));
    // The screens whose paths are internal to the app (`internal`) are in the config but no link opens them.
    expect(
      allRoutes.map(route => route.screen).filter(screen => !covered.has(screen) && !isInternalScreen(screen)),
    ).toEqual([]);
  });

  it('has a row that opens every screen in the linking config', () => {
    const covered = new Set(linkTable.map(row => row.screen));
    const screens = configuredScreens(navigationLinking.config?.screens ?? {});
    // A navigator that only holds other screens is never the focused route.
    const containers = new Set(['OobeStackNavigator', 'RootContentScreen']);
    expect(
      screens.filter(
        screen =>
          !covered.has(screen) &&
          !containers.has(screen) &&
          !/(Tab|Destination)$/.test(screen) &&
          !isInternalScreen(screen),
      ),
    ).toEqual([]);
  });

  it('has a row that opens the web view and one that opens nothing', () => {
    expect(linkTable.some(row => row.screen === 'SiteUILinkScreen')).toBe(true);
    expect(linkTable.some(row => row.screen === undefined)).toBe(true);
  });

  it('explains every known issue', () => {
    const issues = linkTable.filter(row => row.knownIssue !== undefined);
    expect(issues.length).toBeGreaterThan(0);
    expect(issues.filter(row => !row.knownIssue)).toEqual([]);
  });

  it('writes a state back to the path it was read from, except where the config normalizes', () => {
    // Paths the config writes differently: an alias is written as its main path, and a value equal to the screen's
    // default is left out.
    const normalized: Record<string, string> = {
      // The create pages are aliases of the edit pages, which are written with their ID.
      '/admin/announcement/create': '/admin/announcement/undefined/edit',
      '/admin/clients/create': '/admin/clients/undefined/edit',
      '/admin/locations/create': '/admin/locations/undefined/edit',
      '/admin/dailytheme/create': '/admin/dailytheme/undefined/edit',
      '/admin/hunt/create': '/admin/hunt/undefined/edit',
      // The link spreadsheet screen shows its verification on the same page, so the web UI's verify page is an alias.
      '/admin/performer/link/verify': '/admin/performer/link',
      '/admin/dailythemes': '/dailyThemes',
      '/admin/hunts': '/hunts',
      '/communitysupport/seamail': '/seamail?asPrivilegedUser=CommunitySupport',
      '/directory': '/users',
      [`/forum//${UUID}`]: `/forum/${UUID}`,
      '/lfg/all': '/lfg',
      '/lfg/open': '/lfg',
      '/moderator/seamail': '/seamail?asPrivilegedUser=moderator',
      '/privateevent/list': '/seamail?chatCategory=privateEvent',
      [`/profile/edit/${UUID}`]: `/profile/edit?userID=${UUID}`,
      '/profile/sam': '/username/sam',
      '/quartermaster/about': '/quartermaster',
      '/quartermaster/need': '/quartermaster',
      '/quartermaster/owned': '/quartermaster',
      '/reports/open': '/reports',
      '/reports/true': '/reports/closed',
    };
    const written = Object.fromEntries(
      linkTable
        .filter(
          row => row.screen && row.screen !== 'SiteUILinkScreen' && !row.knownIssue && !pathOf(row.url).includes('?'),
        )
        .map(row => {
          const path = '/' + pathOf(row.url).replace(/\/$/, '');
          const state = getStateFromPath(path, navigationLinking.config);
          return [path, getPathFromState(state!, navigationLinking.config)];
        })
        .filter(([path, back]) => path !== back),
    );
    expect(written).toEqual(normalized);
  });
});
