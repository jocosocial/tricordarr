import {getDrawerItemKeyForRoute, isDrawerDestinationRoute} from '#src/Libraries/Drawer/DrawerSections';
import {getMoreRootRouteName, type LinkStateLike, moveDestinationLinkToMoreTab} from '#src/Libraries/MoreTab';

describe('route to drawer item map', () => {
  it('maps a destination root screen to its drawer row', () => {
    expect(getDrawerItemKeyForRoute('PhotostreamScreen')).toBe('photostream');
    expect(getDrawerItemKeyForRoute('PerformerListScreen')).toBe('performers');
    expect(getDrawerItemKeyForRoute('MainSettingsScreen')).toBe('settings');
    expect(getDrawerItemKeyForRoute('AdminScreen')).toBe('admin');
  });

  it('does not depend on the roles of the current user', () => {
    expect(getDrawerItemKeyForRoute('ModeratorHomeScreen')).toBe('moderator');
    expect(getDrawerItemKeyForRoute('CommunitySupportHomeScreen')).toBe('communitySupport');
  });

  it('leaves out screens that are not a destination root', () => {
    expect(getDrawerItemKeyForRoute('PerformerScreen')).toBeUndefined();
    expect(getDrawerItemKeyForRoute('UserProfileScreen')).toBeUndefined();
    expect(getDrawerItemKeyForRoute('LighterScreen')).toBeUndefined();
    expect(getDrawerItemKeyForRoute(undefined)).toBeUndefined();
  });

  it('answers whether a route is a destination root', () => {
    expect(isDrawerDestinationRoute('FaqScreen')).toBe(true);
    expect(isDrawerDestinationRoute('EventScreen')).toBe(false);
  });
});

describe('getMoreRootRouteName', () => {
  it('reads the first route of the mounted stack', () => {
    expect(
      getMoreRootRouteName({
        name: 'MoreTab',
        state: {routes: [{name: 'PhotostreamScreen'}, {name: 'PerformerScreen'}]},
      }),
    ).toBe('PhotostreamScreen');
  });

  it('falls back to the route the tab was opened with before its stack mounts', () => {
    expect(getMoreRootRouteName({name: 'MoreTab', params: {state: {routes: [{name: 'FaqScreen'}]}}})).toBe('FaqScreen');
    expect(getMoreRootRouteName({name: 'MoreTab', params: {screen: 'MapScreen'}})).toBe('MapScreen');
  });

  it('has nothing for a missing or empty tab', () => {
    expect(getMoreRootRouteName(undefined)).toBeUndefined();
    expect(getMoreRootRouteName({name: 'MoreTab'})).toBeUndefined();
  });
});

const linkState = (...homeRoutes: {name: string; params?: object; state?: LinkStateLike}[]): LinkStateLike => ({
  routes: [
    {
      name: 'RootContentScreen',
      state: {routes: [{name: 'HomeTab', state: {routes: [{name: 'MainScreen'}, ...homeRoutes]}}]},
    },
  ],
});

const moreRoute = (state: LinkStateLike | undefined) => state?.routes[0].state?.routes[0];

describe('moveDestinationLinkToMoreTab', () => {
  it('moves a drawer destination from Today to the More tab, dropping the injected Today route', () => {
    const next = moveDestinationLinkToMoreTab(linkState({name: 'PhotostreamScreen', params: {foo: 1}}));
    expect(moreRoute(next)?.name).toBe('MoreTab');
    expect(moreRoute(next)?.state?.routes).toEqual([{name: 'PhotostreamScreen', params: {foo: 1}}]);
    expect(moreRoute(next)?.state?.index).toBe(0);
  });

  it('keeps the routes stacked above the destination', () => {
    const next = moveDestinationLinkToMoreTab(linkState({name: 'PerformerListScreen'}, {name: 'PerformerScreen'}));
    expect(moreRoute(next)?.state?.routes.map(route => route.name)).toEqual(['PerformerListScreen', 'PerformerScreen']);
    expect(moreRoute(next)?.state?.index).toBe(1);
  });

  it('moves the settings destination with its nested state', () => {
    const settings = {name: 'MainSettingsScreen', state: {routes: [{name: 'SettingsScreen'}]}};
    const next = moveDestinationLinkToMoreTab(linkState(settings));
    expect(moreRoute(next)?.state?.routes[0]).toEqual(settings);
  });

  it('leaves a link that is not a destination root in Today', () => {
    const state = linkState({name: 'UserProfileScreen', params: {userID: 'x'}});
    expect(moveDestinationLinkToMoreTab(state)).toBe(state);
  });

  it('leaves the Today link itself alone', () => {
    const state = linkState();
    expect(moveDestinationLinkToMoreTab(state)).toBe(state);
  });

  it('leaves other tabs alone', () => {
    const state: LinkStateLike = {
      routes: [
        {name: 'RootContentScreen', state: {routes: [{name: 'LfgTab', state: {routes: [{name: 'LfgListScreen'}]}}]}},
      ],
    };
    expect(moveDestinationLinkToMoreTab(state)).toBe(state);
  });

  it('passes undefined through', () => {
    expect(moveDestinationLinkToMoreTab(undefined)).toBeUndefined();
  });

  it('does not mutate its input', () => {
    const state = linkState({name: 'FaqScreen'});
    const snapshot = JSON.stringify(state);
    moveDestinationLinkToMoreTab(state);
    expect(JSON.stringify(state)).toBe(snapshot);
  });
});
