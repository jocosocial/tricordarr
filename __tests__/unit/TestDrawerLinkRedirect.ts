import {getStateFromPath} from '@react-navigation/core';

import {
  buildMoreLinkState,
  getDrawerRedirectForRoute,
  getDrawerRedirectForState,
  getMoreLinkStateTarget,
  type LinkStateLike,
} from '#src/Libraries/Drawer/DrawerLinkRedirect';
import {buildDrawerSections, type DrawerSectionInputs} from '#src/Libraries/Drawer/DrawerSections';
import {getMoreTabStatus, getOpenMoreActions} from '#src/Libraries/Drawer/MoreTab';
import {navigationLinking} from '#src/Libraries/Linking';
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

const destinations = buildDrawerSections(everyRole)
  .flatMap(section => section.items)
  .filter(item => item.kind === 'destination');

const resolve = (path: string) =>
  getStateFromPath(path.replace(appLinkPrefix, ''), navigationLinking.config) as LinkStateLike | undefined;

describe('getDrawerRedirectForState', () => {
  it('sends the link of every drawer row to that row on a tablet chrome', () => {
    for (const item of destinations) {
      const redirect = getDrawerRedirectForState(resolve(item.url!), 'rail');
      expect({key: item.key, name: redirect?.name}).toEqual({key: item.key, name: item.target?.name});
    }
  });

  it('keeps the defining params of the destination', () => {
    const favorites = destinations.find(item => item.key === 'favorites')!;
    expect(getDrawerRedirectForState(resolve(favorites.url!), 'drawer')?.params).toMatchObject({mode: 'favorite'});
  });

  it('never redirects on the bottom bar chrome', () => {
    for (const item of destinations) {
      expect(getDrawerRedirectForState(resolve(item.url!), 'bottomBar')).toBeNull();
    }
  });

  it('leaves links to specific content alone', () => {
    const id = '11111111-2222-3333-4444-555555555555';
    for (const path of [
      `forum/${id}`,
      `user/${id}`,
      `seamail/${id}`,
      `lfg/${id}`,
      'seamail',
      'forums',
      'settings/login',
      'users/blocked',
      'lfg',
    ]) {
      expect({path, redirect: getDrawerRedirectForState(resolve(path), 'rail')}).toEqual({path, redirect: null});
    }
  });

  it('handles nothing and unresolvable paths', () => {
    expect(getDrawerRedirectForState(undefined, 'rail')).toBeNull();
    expect(getDrawerRedirectForState({routes: []}, 'rail')).toBeNull();
  });
});

describe('getDrawerRedirectForRoute', () => {
  it('matches the route and the params a destination defines, and carries the link params along', () => {
    expect(getDrawerRedirectForRoute('UserDirectoryScreen', undefined, 'rail')).toEqual({
      name: 'UserDirectoryScreen',
      params: undefined,
    });
    expect(getDrawerRedirectForRoute('QuartermasterListScreen', {mine: true}, 'drawer')?.params).toEqual({mine: true});
    expect(getDrawerRedirectForRoute('UsersListScreen', {mode: 'favorite'}, 'rail')).not.toBeNull();
    expect(getDrawerRedirectForRoute('UsersListScreen', undefined, 'rail')?.params).toEqual({mode: 'favorite'});
    expect(getDrawerRedirectForRoute('UsersListScreen', {mode: 'block'}, 'rail')).toBeNull();
    expect(getDrawerRedirectForRoute('ForumThreadScreen', {forumID: 'x'}, 'rail')).toBeNull();
  });

  it('does nothing on the bottom bar chrome', () => {
    expect(getDrawerRedirectForRoute('UserDirectoryScreen', undefined, 'bottomBar')).toBeNull();
  });
});

describe('the More link state', () => {
  it('round trips a destination', () => {
    const target = {name: 'UsersListScreen' as const, params: {mode: 'favorite'}};
    expect(getMoreLinkStateTarget(buildMoreLinkState(target))).toEqual(target);
  });

  it('is not claimed by an ordinary link state', () => {
    expect(getMoreLinkStateTarget(resolve('directory'))).toBeNull();
    expect(getMoreLinkStateTarget(undefined)).toBeNull();
  });
});

describe('getOpenMoreActions', () => {
  const target = {name: 'FaqScreen' as const};

  it('resets a mounted More stack, then focuses the tab', () => {
    const status = getMoreTabStatus({
      index: 0,
      routes: [
        {key: 'home-1', name: 'HomeTab'},
        {key: 'more-1', name: 'MoreTab', state: {key: 'more-stack', routes: [{key: 'a', name: 'MapScreen'}]}},
      ],
    });
    const actions = getOpenMoreActions(status, 'tabs-1', target);
    expect(actions.map(action => action.type)).toEqual(['RESET', 'NAVIGATE']);
    expect(actions[0].target).toBe('more-stack');
    expect(actions[1].target).toBe('tabs-1');
  });

  it('opens an unmounted More tab with the destination as its only route', () => {
    const status = getMoreTabStatus({index: 0, routes: [{key: 'more-1', name: 'MoreTab'}]});
    const actions = getOpenMoreActions(status, 'tabs-1', target);
    expect(actions).toHaveLength(1);
    expect(actions[0].payload).toMatchObject({name: 'MoreTab', params: {screen: 'FaqScreen', initial: true}});
  });

  it('addresses the tab through its root route when the tabs have no state yet', () => {
    const actions = getOpenMoreActions(getMoreTabStatus(undefined), undefined, target);
    expect(actions).toHaveLength(1);
    expect(actions[0].payload).toMatchObject({name: 'RootContentScreen', params: {screen: 'MoreTab'}});
  });
});
