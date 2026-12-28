import {useSyncExternalStore} from 'react';
import {AppState, type AppStateStatus} from 'react-native';

const subscribe = (onChange: () => void) => {
  const subscription = AppState.addEventListener('change', onChange);
  return () => subscription.remove();
};

const getAppState = (): AppStateStatus => (AppState.currentState ?? 'unknown') as AppStateStatus;

/**
 * Whether the app is in the foreground, as React Native's `AppState` reports it.
 *
 * Use this and not the hook in `@react-native-community/hooks`, which loses a change that lands between its first
 * render and its effect. An iOS cold start becomes active in that gap, and a component that stays mounted would then
 * think the app was in the background until the user left and came back.
 */
export const useAppState = (): AppStateStatus => useSyncExternalStore(subscribe, getAppState);
