import {readFileSync} from 'fs';
import {join} from 'path';

import {getStateFromPath} from '@react-navigation/core';

import {navigationLinking} from '#src/Libraries/Linking';

/**
 * Keeps the app's link config in step with Swiftarr's web UI. specs/SiteRoutes.generated.json lists the web UI's pages
 * (`npm run codegen:site-routes`). Each must open a native screen, or be listed with a reason in
 * specs/SiteRouteFallThroughs.json as a page the site UI is meant to handle.
 */

interface SiteRoute {
  path: string;
  file: string;
}

const specs = join(__dirname, '..', '..', 'specs');
const siteRoutes: SiteRoute[] = JSON.parse(readFileSync(join(specs, 'SiteRoutes.generated.json'), 'utf8')).routes;
const fallThroughs: Record<string, string> = JSON.parse(
  readFileSync(join(specs, 'SiteRouteFallThroughs.json'), 'utf8'),
).routes;

const uuid = 'B13F1F2C-6CAC-4A33-A0AC-A19873EF5A12';

/**
 * What a path parameter looks like in a real link. IDs are UUIDs unless the server uses something else.
 */
const sampleParams: Record<string, string> = {
  postID: '123',
  scheduleLogID: '1',
  mkSongID: '1',
  eventUID: 'ABC123',
  username: 'sam',
  userRole: 'shutternaut',
  searchString: 'abc',
};

/**
 * A link to the route with a realistic value for each path parameter.
 */
const sampleUrl = (routePath: string): string =>
  routePath.replace(/:(\w+)/g, (_match, name: string) => sampleParams[name] ?? uuid);

/**
 * Whether the app would send a link to the site UI instead of a native screen. The web UI's root has no screen, so
 * opening it doesn't navigate at all.
 */
const fallsThrough = (url: string): boolean => {
  let state = getStateFromPath(url, navigationLinking.config) as
    {routes: {name: string; state?: unknown}[]; index?: number} | undefined;
  let name: string | undefined;
  while (state) {
    const route = state.routes[state.index ?? state.routes.length - 1];
    name = route.name;
    state = route.state as typeof state;
  }
  return name === undefined || name === 'SiteUILinkScreen';
};

describe('site UI route coverage', () => {
  it('lists the site UI routes', () => {
    expect(siteRoutes.length).toBeGreaterThan(100);
  });

  it('opens every web UI page natively, unless it is listed as a fall-through', () => {
    const unhandled = siteRoutes
      .filter(route => fallsThrough(sampleUrl(route.path)) && !(route.path in fallThroughs))
      .map(route => `${route.path} (${route.file})`);
    expect(unhandled).toEqual([]);
  });

  it('lists only fall-throughs that still fall through', () => {
    const handledNow = Object.keys(fallThroughs).filter(routePath => !fallsThrough(sampleUrl(routePath)));
    expect(handledNow).toEqual([]);
  });

  it('lists only fall-throughs that the web UI still has', () => {
    const known = new Set(siteRoutes.map(route => route.path));
    expect(Object.keys(fallThroughs).filter(routePath => !known.has(routePath))).toEqual([]);
  });

  it('gives every fall-through a reason', () => {
    expect(Object.entries(fallThroughs).filter(([, reason]) => reason.trim() === '')).toEqual([]);
  });
});
