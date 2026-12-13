import {getVisibleTabState, isTabRouteVisible} from '#src/Components/Navigation/TabBarItems';

const routes = [
  {key: 'home-1', name: 'HomeTab'},
  {key: 'forums-1', name: 'ForumsTab'},
  {key: 'photostream-1', name: 'PhotostreamDestination'},
  {key: 'settings-1', name: 'SettingsDestination'},
];

describe('hidden tabs', () => {
  it('never lists a destination tab', () => {
    expect(isTabRouteVisible('PhotostreamDestination')).toBe(false);
    expect(isTabRouteVisible('SettingsDestination')).toBe(false);
    expect(isTabRouteVisible('HomeTab')).toBe(true);
  });

  it('drops the destination tabs from the state a bottom bar draws and keeps the focused tab', () => {
    const state = getVisibleTabState({index: 1, routes});
    expect(state.routes.map(route => route.name)).toEqual(['HomeTab', 'ForumsTab']);
    expect(state.index).toBe(1);
  });

  it('draws no tab active while a destination has focus', () => {
    expect(getVisibleTabState({index: 2, routes}).index).toBe(-1);
  });
});
