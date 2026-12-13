import {getVisibleTabState, isTabRouteVisible} from '#src/Components/Navigation/TabBarItems';

const routes = [
  {key: 'home-1', name: 'HomeTab'},
  {key: 'forums-1', name: 'ForumsTab'},
  {key: 'more-1', name: 'MoreTab'},
];

describe('hidden tabs', () => {
  it('never lists the More tab', () => {
    expect(isTabRouteVisible('MoreTab')).toBe(false);
    expect(isTabRouteVisible('HomeTab')).toBe(true);
  });

  it('drops the More tab from the state a bottom bar draws and keeps the focused tab', () => {
    const state = getVisibleTabState({index: 1, routes});
    expect(state.routes.map(route => route.name)).toEqual(['HomeTab', 'ForumsTab']);
    expect(state.index).toBe(1);
  });

  it('falls back to the first tab while the More tab has focus, so the bar never indexes a missing route', () => {
    expect(getVisibleTabState({index: 2, routes}).index).toBe(0);
  });
});
