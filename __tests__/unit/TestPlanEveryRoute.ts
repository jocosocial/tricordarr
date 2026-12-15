// OpenPath reads the logger, which pulls in native modules that Jest does not load.
jest.mock('#src/Libraries/Logger', () => ({
  createLogger: () => ({debug: jest.fn(), info: jest.fn(), warn: jest.fn(), error: jest.fn()}),
}));

import {ReportContentType} from '#src/Enums/ReportContentType';
import {AppPaths} from '#src/Libraries/AppPaths';
import {resolveInAppLink} from '#src/Libraries/InAppLink';
import {executePathPlan, type PathNavigator, planPath} from '#src/Libraries/OpenPath';
import {allRoutes, opensInDestination} from '#src/Libraries/RouteDefinitions';

const ID = '0b7a5a52-1c2e-4b9a-9d6e-3f1f0c2a7b11';

/** A concrete path for a pattern: each param becomes a UUID (valid for every param kind but a few, listed below). */
const fill = (pattern: string): string =>
  pattern.replace(/\/:\w+\?/g, '').replace(/:(\w+)/g, (_m, name: string) => {
    if (name === 'mode') {
      return 'block';
    }
    if (/ID$/.test(name) && name !== 'deckNumber') {
      return ID;
    }
    return '3';
  });

/** The paths to try: every route with a `path`, and the routes that only a link reaches, through their builders. */
const PATHS: [string, string][] = [
  ...allRoutes.map(route => [route.screen, `/${fill(route.path)}`] as [string, string]),
  ['ReportScreen', AppPaths.report(ReportContentType.forumPost, '12')],
  ['UsersListScreen', AppPaths.usersList('mute')],
  ['UsersListScreen', AppPaths.usersList('block')],
];

/** A fake navigator whose current stack holds `routeNames`, recording what is dispatched. */
const fakeNavigator = (routeNames: string[]) => {
  const dispatch = jest.fn();
  const navigator: PathNavigator = {
    dispatch,
    getState: () => ({index: 0, routeNames, routes: [{name: routeNames[0] ?? 'None'}]}),
  };
  return {navigator, dispatch};
};

describe('opening every path in the route table', () => {
  it.each(PATHS)(
    '%s %s opens without throwing, in a stack that has the screen and one that does not',
    (screen, path) => {
      const resolved = resolveInAppLink(path);
      expect(resolved).toBeDefined();
      const opened = resolved!.screen;

      for (const routeNames of [[], ['SomeOtherScreen'], [opened]]) {
        const {navigator, dispatch} = fakeNavigator(routeNames);
        const plan = planPath(path, routeNames);
        expect(plan.kind).not.toBe('none');
        const isRootPlan = plan.kind === 'destination' || plan.kind === 'tab';
        // A screen of the current stack is a push on it, except a destination's page that opens in its own tab.
        const expectedKind = opensInDestination(opened) ? 'link' : 'stack';
        expect(!routeNames.includes(opened) || isRootPlan || plan.kind === expectedKind).toBe(true);
        expect(plan.kind !== 'stack' || plan.screen === opened).toBe(true);
        const openDestination = jest.fn(() => true);
        expect(() => executePathPlan(plan, path, {}, {navigator, openDestination})).not.toThrow();
        expect(() => executePathPlan(plan, path, {mode: 'popToOrPush'}, {navigator, openDestination})).not.toThrow();
        expect(plan.kind !== 'stack' || dispatch.mock.calls.length > 0).toBe(true);
      }
    },
  );

  it('opens the Settings pages marked push:false in their own tab even from a stack that registers them', () => {
    const path = '/notifications';
    expect(planPath(path, ['NotificationLogScreen']).kind).toBe('link');
  });

  it('pushes a link-only screen onto the current stack', () => {
    const plan = planPath(AppPaths.report(ReportContentType.forumPost, '12'), ['ReportScreen']);
    expect(plan).toMatchObject({kind: 'stack', screen: 'ReportScreen'});
  });
});
