jest.mock('#src/Libraries/Logger', () => ({
  createLogger: () => ({debug: jest.fn(), info: jest.fn(), warn: jest.fn(), error: jest.fn()}),
}));

import {findFocusedRoute} from '@react-navigation/native';

import {AppPaths} from '#src/Libraries/AppPaths';
import {getExternalLinkState, resolveInAppLink} from '#src/Libraries/InAppLink';
import {planPath} from '#src/Libraries/OpenPath';
import type {RouteSpec} from '#src/Navigation/RouteTable/RouteSpec';
import {ROUTES} from '#src/Navigation/RouteTable/RouteTable';

/** A path of each kind of internal screen, as the app builds it. */
const INTERNAL_PATHS: [string, string][] = [
  ['OobeServerScreen', AppPaths.oobeServer({mode: 'firstRun', serverUrl: 'https://twitarr.com'})],
  ['OobeSessionScreen', AppPaths.oobeSession({mode: 'boarding'})],
  ['OobeLocationScreen', AppPaths.oobeLocation()],
  ['RecoveryKeyScreen', AppPaths.recoveryKey({pendingSignInID: '1'})],
  ['AccountRecoveryScreen', AppPaths.accountRecovery({serverUrl: 'https://twitarr.com'})],
  ['KrakenTalkCreateScreen', AppPaths.krakenTalkCreate({initialUserID: 'abc'})],
  ['KrakenTalkActiveCallScreen', AppPaths.krakenTalkActiveCall({callID: 'abc'})],
  ['PerformerCreateScreen', AppPaths.performerCreate({performerType: 'shadow'})],
  ['QueryDataSettingsScreen', AppPaths.queryDataSettings('hash')],
  ['LogViewerScreen', AppPaths.logViewer()],
  ['MicroKaraokeSongScreen', AppPaths.microKaraokeSong(3)],
];

describe('internal paths', () => {
  it.each(INTERNAL_PATHS)('%s resolves for the app and is marked internal', (screen, path) => {
    expect(resolveInAppLink(path)).toMatchObject({screen, internal: true});
    expect((ROUTES[screen as keyof typeof ROUTES] as RouteSpec).internal).toBe(true);
    // The app can still open it.
    expect(planPath(path, [screen])).toMatchObject({kind: 'stack', screen});
  });

  it.each(INTERNAL_PATHS)('%s is not opened by a link from outside the app', (_screen, path) => {
    expect(getExternalLinkState(path)).toBeUndefined();
    expect(getExternalLinkState(`${path}${path.includes('?') ? '&' : '?'}account=acct-1`)).toBeUndefined();
  });

  it('still opens the screens a link may open', () => {
    const state = getExternalLinkState(AppPaths.forumCategories());
    expect(state && findFocusedRoute(state).name).toBe('ForumCategoriesScreen');
    const login = getExternalLinkState(AppPaths.login({username: 'sam'}));
    expect(login && findFocusedRoute(login).name).toBe('LoginScreen');
  });

  it('keeps the SiteUI sections out of links from outside the app', () => {
    const state = getExternalLinkState(AppPaths.siteUI({resource: 'performer/add', admin: true}));
    const route = state && findFocusedRoute(state);
    expect(route?.name).toBe('SiteUIScreen');
    expect(route?.params).not.toHaveProperty('admin');
  });
});
