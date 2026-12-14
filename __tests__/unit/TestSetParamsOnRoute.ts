/**
 * setParamsOnRoute must reach a route in any tab, not only the focused one. React Navigation 7 passes an action down to
 * child navigators only when it names a `target`, so the action has to target the navigator that holds the route.
 * Without it, a post from a thread opened on the Settings tab (via Drafts) could not update the Forums tab's list.
 */
jest.mock('#src/Libraries/Logger', () => ({
  createLogger: () => ({debug: jest.fn(), info: jest.fn(), warn: jest.fn(), error: jest.fn()}),
}));

import {navigationRef, setParamsOnRoute} from '#src/Libraries/NavigationRef';

// Root stack > tab navigator > one stack per tab. Settings is focused; the Forums stack is in the background.
const rootState = {
  key: 'root-stack',
  index: 0,
  routes: [
    {
      key: 'content-route',
      name: 'RootContentScreen',
      state: {
        key: 'tabs',
        index: 1,
        routes: [
          {
            key: 'forums-tab',
            name: 'ForumsTab',
            state: {
              key: 'forums-stack',
              index: 1,
              routes: [
                {key: 'categories-route', name: 'ForumCategoriesScreen'},
                {key: 'category-route', name: 'ForumCategoryScreen'},
              ],
            },
          },
          {
            key: 'settings-tab',
            name: 'SettingsTab',
            state: {
              key: 'settings-stack',
              index: 1,
              routes: [
                {key: 'drafts-route', name: 'DraftsSettingsScreen'},
                {key: 'thread-route', name: 'ForumThreadScreen'},
              ],
            },
          },
        ],
      },
    },
  ],
};

let dispatchSpy: jest.SpyInstance;

beforeEach(() => {
  jest.spyOn(navigationRef, 'isReady').mockReturnValue(true);
  // The test state is a hand-built tree, not a full typed NavigationState.
  jest.spyOn(navigationRef, 'getRootState').mockReturnValue(rootState as never);
  dispatchSpy = jest.spyOn(navigationRef, 'dispatch').mockImplementation(() => undefined);
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('setParamsOnRoute', () => {
  it('targets the navigator holding a route in a background tab', () => {
    setParamsOnRoute('category-route', {scrollToTopIntent: 1});

    expect(dispatchSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'SET_PARAMS',
        payload: {params: {scrollToTopIntent: 1}},
        source: 'category-route',
        target: 'forums-stack',
      }),
    );
  });

  it('targets the focused stack for a route in it', () => {
    setParamsOnRoute('drafts-route', {scrollToTopIntent: 2});

    expect(dispatchSpy).toHaveBeenCalledWith(
      expect.objectContaining({source: 'drafts-route', target: 'settings-stack'}),
    );
  });

  it('leaves the target off for a key that is not in the tree', () => {
    setParamsOnRoute('missing-route', {scrollToTopIntent: 3});

    const action = dispatchSpy.mock.calls[0][0] as Record<string, unknown>;
    expect(action.source).toBe('missing-route');
    expect(action).not.toHaveProperty('target');
  });

  it('does nothing before navigation is ready', () => {
    jest.spyOn(navigationRef, 'isReady').mockReturnValue(false);
    setParamsOnRoute('category-route', {scrollToTopIntent: 4});

    expect(dispatchSpy).not.toHaveBeenCalled();
  });
});
