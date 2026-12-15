import type {LinkingOptions} from '@react-navigation/native';
import type {z} from 'zod';

import {DESTINATION_SCREENS, type DestinationKey, getDestinationTabName} from '#src/Libraries/Drawer/Destinations';
import {queryFieldParser} from '#src/Libraries/Network/QueryDecoding';
import {appLinkPrefix, universalLinkHosts} from '#src/Libraries/UrlParser';
import {getLinkPattern, type MainTab, type RouteSpec} from '#src/Navigation/RouteTable/RouteSpec';
import {ROUTES} from '#src/Navigation/RouteTable/RouteTable';
import type {RootStackParamList} from '#src/Navigation/Stacks/Root/RootStackComponents';

/** A screen's entry in a linking config: its pattern alone, or the pattern with what it needs beside it. */
type ScreenLinkConfig = string | {path: string; alias?: string[]; parse?: object; stringify?: object};

/** A navigator's part of the config: the screens a link can open in it, and the one that sits beneath them. */
interface NavigatorLinkConfig {
  initialRouteName?: string;
  screens: Record<string, unknown>;
}

/**
 * A config's `parse` entries for the query params of a route, read through the schema that describes them
 * (`RouteQueryStructs`), so a number, boolean or enum the app put on an in-app path (`AppPaths`) arrives as the type
 * the screen expects. A value that does not decode leaves the param off, as if it were absent.
 */
const queryParse = (
  schema: z.ZodType,
  ...keys: readonly string[]
): Record<string, (value?: string | string[]) => unknown> =>
  Object.fromEntries(keys.map(key => [key, queryFieldParser(schema, key)]));

/**
 * What the linking config says about one screen: its pattern (`getLinkPattern`: the path with its UUID and other
 * constraints), its aliases, and how the values read from the URL become route params. Undefined for a screen no link
 * opens.
 */
const getScreenLinkConfig = (spec: RouteSpec): ScreenLinkConfig | undefined => {
  const path = getLinkPattern(spec);
  if (path === undefined) {
    return undefined;
  }
  const parse = {...(spec.query ? queryParse(spec.query.schema, ...spec.query.keys) : undefined), ...spec.parse};
  if (!spec.aliases && Object.keys(parse).length === 0 && !spec.stringify) {
    return path;
  }
  return {
    path,
    ...(spec.aliases ? {alias: [...spec.aliases]} : undefined),
    ...(Object.keys(parse).length > 0 ? {parse} : undefined),
    ...(spec.stringify ? {stringify: spec.stringify} : undefined),
  };
};

/** The screens of each place a link can open, collected from the route table in its order. */
interface LinkPlaces {
  /** The setup flow's screens, by name. */
  oobe: Record<string, ScreenLinkConfig>;
  /** The root container's own screens (Lighter). */
  root: Record<string, ScreenLinkConfig>;
  /** The screens of each main tab's stack. */
  tabs: Record<MainTab, Record<string, ScreenLinkConfig>>;
  /** The screens of each destination's tab, its root and the screens it pushes. */
  destinations: Partial<Record<DestinationKey, Record<string, ScreenLinkConfig>>>;
  /** The Settings stack's pages, nested in the Settings destination's root screen. */
  settings: Record<string, ScreenLinkConfig>;
}

const collectLinkPlaces = (): LinkPlaces => {
  const places: LinkPlaces = {
    oobe: {},
    root: {},
    tabs: {HomeTab: {}, SeamailTab: {}, LfgTab: {}, ScheduleTab: {}, ForumsTab: {}},
    destinations: {},
    settings: {},
  };
  for (const [screen, spec] of Object.entries(ROUTES) as [string, RouteSpec][]) {
    const config = getScreenLinkConfig(spec);
    const {place} = spec;
    if (config === undefined) {
      continue;
    }
    switch (place.kind) {
      case 'root':
        (place.navigator ? places.oobe : places.root)[screen] = config;
        break;
      case 'tabRoot':
      case 'tab':
      case 'shared':
        places.tabs[place.tab][screen] = config;
        break;
      case 'destination':
      case 'child':
        (places.destinations[place.key as DestinationKey] ??= {})[screen] = config;
        break;
      case 'settings':
        places.settings[screen] = config;
        break;
    }
  }
  return places;
};

/** The tab config of a main tab: its stack opens at the tab's root screen, whatever a link adds on top of it. */
const getTabLinkConfig = (tab: MainTab, screens: Record<string, ScreenLinkConfig>): NavigatorLinkConfig => ({
  initialRouteName: (Object.entries(ROUTES) as [string, RouteSpec][]).find(
    ([, spec]) => spec.place.kind === 'tabRoot' && spec.place.tab === tab,
  )?.[0],
  screens,
});

/**
 * The hidden tab configs of the drawer destinations, so a link to a destination's root path (`/photostream`) resolves
 * into that destination's tab, and a link to one of its child screens resolves into the same tab with the root beneath
 * it (Layout.md section 7.2). The Settings destination's root screen nests the Settings stack's pages.
 */
const getDestinationLinkConfigs = (places: LinkPlaces): Record<string, NavigatorLinkConfig> => {
  const configs: Record<string, NavigatorLinkConfig> = {};
  for (const key of Object.keys(DESTINATION_SCREENS) as DestinationKey[]) {
    const root = DESTINATION_SCREENS[key] as string;
    const screens: Record<string, unknown> = {...places.destinations[key]};
    if (key === 'settings') {
      screens[root] = {screens: places.settings};
    }
    if (screens[root] === undefined) {
      continue;
    }
    // The root first, then what hangs off it, as the Today tab's config listed them before it was split.
    const {[root]: rootConfig, ...rest} = screens;
    configs[getDestinationTabName(key)] = {initialRouteName: root, screens: {[root]: rootConfig, ...rest}};
  }
  return configs;
};

const linkPlaces = collectLinkPlaces();

/**
 * Route map of all routes necessary for deep linking, derived from the route table (`RouteTable.ts`): each screen's
 * place says which tab's config it joins, and its path, constraints, aliases and query come from the same entry. The
 * tabs follow the routes of the Swiftarr web UI loosely. The initialRouteName's cannot be undefined or you'll lose
 * initial navigation on link.
 */
const deepLinksConf = {
  screens: {
    OobeStackNavigator: {screens: linkPlaces.oobe},
    RootContentScreen: {
      screens: {
        HomeTab: getTabLinkConfig('HomeTab', linkPlaces.tabs.HomeTab),
        ...getDestinationLinkConfigs(linkPlaces),
        SeamailTab: getTabLinkConfig('SeamailTab', linkPlaces.tabs.SeamailTab),
        LfgTab: getTabLinkConfig('LfgTab', linkPlaces.tabs.LfgTab),
        ScheduleTab: getTabLinkConfig('ScheduleTab', linkPlaces.tabs.ScheduleTab),
        ForumsTab: getTabLinkConfig('ForumsTab', linkPlaces.tabs.ForumsTab),
      },
    },
    ...linkPlaces.root,
  },
} as LinkingOptions<RootStackParamList>['config'];

/**
 * This is the actual Linking object that we export and include in App.tsx.
 * https://developer.android.com/training/app-links
 * NavigationProvider extends `filter` with the checks that depend on the session.
 */
export const navigationLinking: LinkingOptions<RootStackParamList> = {
  prefixes: [appLinkPrefix, ...universalLinkHosts.map(host => `https://${host}`)],
  filter: url => !url.includes('expo-development-client'),
  config: deepLinksConf,
};
