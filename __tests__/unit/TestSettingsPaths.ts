// OpenPath reads the logger, which pulls in native modules that Jest does not load.
jest.mock('#src/Libraries/Logger', () => ({
  createLogger: () => ({debug: jest.fn(), info: jest.fn(), warn: jest.fn(), error: jest.fn()}),
}));

import {getActionFromState, getStateFromPath} from '@react-navigation/native';

import {AppPaths} from '#src/Libraries/AppPaths';
import {navigationLinking} from '#src/Libraries/Linking';
import {planPath} from '#src/Libraries/OpenPath';
import {SettingsStackScreenComponents} from '#src/Navigation/Stacks/Settings/SettingsStackComponents';

/** The navigate action a path becomes when it opens through the linking config, as `openPath` dispatches it. */
const linkAction = (path: string) => {
  const state = getStateFromPath(path, navigationLinking.config);
  return state ? getActionFromState(state, navigationLinking.config) : undefined;
};

describe('Settings pages are screens of the Settings destination stack', () => {
  it.each([
    ['login', AppPaths.login({serverUrl: 'https://twitarr.com', username: 'sam'}), 'LoginScreen'],
    ['registerConduct', AppPaths.registerConduct(), 'RegisterConductScreen'],
    ['accountManagement', AppPaths.accountManagement(), 'AccountManagementScreen'],
    ['accountsSettings', AppPaths.accountsSettings(), 'AccountsSettingsScreen'],
  ])('opens %s from another stack by switching to the Settings tab', (_name, path, screen) => {
    // A Forums stack does not register the page, so the plan is the linking config, not a push.
    expect(planPath(path, ['ForumCategoriesScreen'])).toEqual({kind: 'link'});
    // From inside the Settings stack it is a screen of that stack.
    expect(planPath(path, [screen])).toMatchObject({kind: 'stack', screen});
  });

  it.each([
    ['backgroundConnectionSettings', AppPaths.backgroundConnectionSettings(), 'BackgroundConnectionSettingsScreen'],
    ['pushNotificationSettings', AppPaths.pushNotificationSettings(), 'PushNotificationSettingsScreen'],
  ])('pushes %s on the current stack, so Back returns to where it was opened', (_name, path, screen) => {
    expect(planPath(path, ['MainScreen'])).toMatchObject({kind: 'stack', screen});
  });

  it('puts the page one level below the Settings tab with the Settings root beneath it', () => {
    const state = getStateFromPath('/login?username=sam', navigationLinking.config);
    const tab = state?.routes[0].state?.routes[0];
    expect(tab?.name).toBe('SettingsDestination');
    // One stack, root first: no navigator nested in the root screen.
    expect(tab?.state?.routes.map(route => route.name)).toEqual(['SettingsScreen', 'LoginScreen']);
    expect(tab?.state?.routes[0].state).toBeUndefined();
  });

  it('navigates into the Settings tab with the page on top of the root, and pops to a copy that is already open', () => {
    // `initial: false` mounts a never-opened tab at its root first, so the root is beneath the page; `pop: true` takes an
    // open tab back to the page's existing copy instead of stacking another, which keeps the tab's history otherwise.
    expect(linkAction('/settings/accounts')).toMatchObject({
      type: 'NAVIGATE',
      payload: {
        name: 'RootContentScreen',
        params: {
          screen: 'SettingsDestination',
          pop: true,
          params: {screen: 'AccountsSettingsScreen', initial: false, pop: true},
        },
      },
    });
  });

  it('opens the Settings root as a destination', () => {
    expect(planPath(AppPaths.settings())).toEqual({kind: 'destination', key: 'settings'});
  });

  it('names the Settings pages without the root', () => {
    expect(SettingsStackScreenComponents).not.toHaveProperty('settingsScreen');
  });
});
