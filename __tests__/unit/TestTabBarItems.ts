import {getTabBarItems, getVisibleTabState, isTabRouteVisible} from '#src/Components/Navigation/TabBarItems';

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

describe('getTabBarItems', () => {
  type TabBarInput = Parameters<typeof getTabBarItems>[0];
  const badgeStyle = {backgroundColor: 'yellow', color: 'black'};
  const tabRoutes = [
    {key: 'forums-1', name: 'ForumsTab'},
    {key: 'schedule-1', name: 'ScheduleTab'},
    {key: 'settings-1', name: 'SettingsDestination'},
  ];
  const input = {
    state: {index: 0, routes: tabRoutes},
    descriptors: {
      'forums-1': {options: {title: 'Forums', tabBarBadge: 3}},
      'schedule-1': {options: {title: 'Schedule', tabBarBadge: 1, tabBarBadgeStyle: badgeStyle}},
      'settings-1': {options: {}},
    },
  } as unknown as TabBarInput;

  it('carries the badge and its style from the tab options', () => {
    const schedule = getTabBarItems(input).find(item => item.route.name === 'ScheduleTab');
    expect(schedule?.label).toBe('Schedule');
    expect(schedule?.badge).toBe(1);
    expect(schedule?.badgeStyle).toEqual(badgeStyle);
  });

  it('flattens an array badge style into one object', () => {
    const arrayInput = {
      ...input,
      descriptors: {
        ...input.descriptors,
        'schedule-1': {options: {tabBarBadge: 1, tabBarBadgeStyle: [{backgroundColor: 'yellow'}, {color: 'black'}]}},
      },
    } as unknown as TabBarInput;
    const schedule = getTabBarItems(arrayInput).find(item => item.route.name === 'ScheduleTab');
    expect(schedule?.badgeStyle).toEqual(badgeStyle);
  });

  it('leaves a tab without a badge style unstyled', () => {
    const forums = getTabBarItems(input).find(item => item.route.name === 'ForumsTab');
    expect(forums?.badge).toBe(3);
    expect(forums?.badgeStyle).toBeUndefined();
  });
});
