import {getMoreFlipTarget, getMoreTabStatus, getMoreTapAction, type TabStateLike} from '#src/Libraries/Drawer/MoreTab';

const tabs = (focused: string, more?: Partial<TabStateLike['routes'][number]>): TabStateLike => {
  const routes = [
    {key: 'home-1', name: 'HomeTab'},
    {key: 'forums-1', name: 'ForumsTab'},
    {key: 'more-1', name: 'MoreTab', ...more},
  ];
  return {index: routes.findIndex(route => route.name === focused), routes};
};

const moreStack = (routes: {key: string; name: string; params?: object}[]) => ({
  key: 'more-stack',
  index: routes.length - 1,
  routes,
});

describe('getMoreTabStatus', () => {
  it('has nothing to say without a More tab', () => {
    expect(getMoreTabStatus(undefined)).toEqual({focused: false, atRoot: true});
    expect(getMoreTabStatus({index: 0, routes: [{key: 'home-1', name: 'HomeTab'}]})).toEqual({
      focused: false,
      atRoot: true,
    });
  });

  it('reports a tab that has not mounted its stack from the route it is about to open', () => {
    const status = getMoreTabStatus(tabs('MoreTab', {params: {screen: 'FaqScreen', params: {a: 1}}}));
    expect(status.focused).toBe(true);
    expect(status.root).toEqual({name: 'FaqScreen', params: {a: 1}});
    expect(status.atRoot).toBe(true);
    expect(status.stackKey).toBeUndefined();
  });

  it('takes the root from the first route of the mounted stack, however deep it is', () => {
    const status = getMoreTabStatus(
      tabs('MoreTab', {
        state: moreStack([
          {key: 'r1', name: 'UsersListScreen', params: {mode: 'favorite'}},
          {key: 'r2', name: 'UserProfileScreen'},
        ]),
      }),
    );
    expect(status.root).toEqual({name: 'UsersListScreen', params: {mode: 'favorite'}});
    expect(status.rootKey).toBe('r1');
    expect(status.stackKey).toBe('more-stack');
    expect(status.atRoot).toBe(false);
  });

  it('is not focused while another tab is, but still knows the root', () => {
    const status = getMoreTabStatus(tabs('HomeTab', {state: moreStack([{key: 'r1', name: 'FaqScreen'}])}));
    expect(status.focused).toBe(false);
    expect(status.root?.name).toBe('FaqScreen');
  });
});

describe('getMoreTapAction', () => {
  const status = (focused: string, routes: {key: string; name: string; params?: object}[]) =>
    getMoreTabStatus(tabs(focused, {state: moreStack(routes)}));

  it('opens a destination that is not the root', () => {
    expect(getMoreTapAction(status('MoreTab', [{key: 'r1', name: 'FaqScreen'}]), {name: 'MainConductScreen'})).toBe(
      'open',
    );
  });

  it('opens the destination when the More tab is not focused, even if it is the root there', () => {
    expect(getMoreTapAction(status('HomeTab', [{key: 'r1', name: 'FaqScreen'}]), {name: 'FaqScreen'})).toBe('open');
  });

  it('scrolls to top when the focused More root is pressed again', () => {
    expect(getMoreTapAction(status('MoreTab', [{key: 'r1', name: 'FaqScreen'}]), {name: 'FaqScreen'})).toBe(
      'scrollToTop',
    );
  });

  it('pops to the root when the focused More root is pressed from a deeper screen', () => {
    const deep = status('MoreTab', [
      {key: 'r1', name: 'FaqScreen'},
      {key: 'r2', name: 'UserProfileScreen'},
    ]);
    expect(getMoreTapAction(deep, {name: 'FaqScreen'})).toBe('popToTop');
  });

  it('opens a sibling that shares the root screen but not its params', () => {
    const blocks = status('MoreTab', [{key: 'r1', name: 'UsersListScreen', params: {mode: 'block'}}]);
    expect(getMoreTapAction(blocks, {name: 'UsersListScreen', params: {mode: 'favorite'}})).toBe('open');
  });
});

describe('getMoreFlipTarget', () => {
  it('sends a user on the More tab to its root, dropping what was deeper', () => {
    const state = tabs('MoreTab', {
      state: moreStack([
        {key: 'r1', name: 'PerformerListScreen'},
        {key: 'r2', name: 'PerformerScreen'},
      ]),
    });
    expect(getMoreFlipTarget(state)).toEqual({name: 'PerformerListScreen', params: undefined});
  });

  it('leaves a user on any other tab alone', () => {
    expect(getMoreFlipTarget(tabs('ForumsTab', {state: moreStack([{key: 'r1', name: 'FaqScreen'}])}))).toBeUndefined();
  });

  it('has nowhere to send a More tab with no root', () => {
    expect(getMoreFlipTarget(tabs('MoreTab'))).toBeUndefined();
  });
});
