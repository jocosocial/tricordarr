import type {BottomTabBarProps} from '@react-navigation/bottom-tabs';
import {CommonActions, type NavigationAction, StackActions} from '@react-navigation/native';

import {type DestinationKey, getDestinationTabName} from '#src/Libraries/Drawer/Destinations';
import {navigationRef} from '#src/Libraries/NavigationRef';
import {OobeStackComponents} from '#src/Navigation/Stacks/Oobe/OobeStackComponents';
import {RootStackComponents} from '#src/Navigation/Stacks/Root/RootStackComponents';

/**
 * Switch to a drawer destination's hidden tab from outside any navigator, keeping whatever the user left there. For
 * the moments before the tab navigator has published its props (`useOpenDestination`); it does not emit `tabPress`.
 *
 * @param key The destination to open.
 * @returns Whether the navigation container was ready to take it.
 */
export const navigateToDestinationTab = (key: DestinationKey): boolean => {
  if (!navigationRef.isReady()) {
    return false;
  }
  // `pop`, so a screen over the tabs (a call) is closed instead of a second set of tabs going on top of it.
  navigationRef.dispatch(
    CommonActions.navigate(RootStackComponents.rootContentScreen, {screen: getDestinationTabName(key)}, {pop: true}),
  );
  return true;
};

/**
 * Open the setup flow to add an account (pick a server, conduct, then log in / create / proceed),
 * starting on `serverUrl` if given. It is a root-level stack, so this works from anywhere: the
 * switcher sheet and the Accounts screen.
 */
export const navigateToAddAccount = (serverUrl?: string): void => {
  if (!navigationRef.isReady()) {
    return;
  }
  navigationRef.dispatch(
    StackActions.push(RootStackComponents.oobeStackNavigator, {
      screen: OobeStackComponents.oobeServerScreen,
      params: {mode: 'addAccount', serverUrl},
    }),
  );
};

/**
 * Close a setup flow that was pushed on top of the app, returning to where the user was.
 *
 * @returns Whether it closed one. False when setup is all there is, with no app underneath to return to.
 */
export const closeSetup = (): boolean => {
  if (!navigationRef.isReady()) {
    return false;
  }
  const state = navigationRef.getRootState();
  if (!state?.index || state.routes[state.index].name !== RootStackComponents.oobeStackNavigator) {
    return false;
  }
  navigationRef.dispatch({...StackActions.pop(), target: state.key});
  return true;
};

/**
 * Open the setup flow to leave pre-registration for the ship, starting at its "Welcome Aboard"
 * screen. Pushed on top of the app, so backing out returns to where the user was.
 */
export const navigateToBoarding = (): void => {
  if (!navigationRef.isReady()) {
    return;
  }
  navigationRef.dispatch(
    StackActions.push(RootStackComponents.oobeStackNavigator, {
      screen: OobeStackComponents.oobePreregistrationScreen,
    }),
  );
};

/**
 * Emits `tabPress` for a tab route, as pressing its button does, so a screen that guards tab presses
 * (useBlockTabPress) can still stop it. Returns false when a listener prevented the press.
 */
export const emitTabPress = (navigation: BottomTabBarProps['navigation'], target: string): boolean =>
  !navigation.emit({type: 'tabPress', target, canPreventDefault: true}).defaultPrevented;

/**
 * Carries out an action that a screen held back (`usePreventRemove`), once the user agrees to leave it. The action goes
 * on as it was, so whatever the user picked opens.
 */
export const resumeNavigationAction = (
  navigation: {dispatch: (action: NavigationAction) => void},
  action: NavigationAction,
): void => navigation.dispatch(action);
