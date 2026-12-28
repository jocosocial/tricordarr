import React, {useLayoutEffect} from 'react';
import {AppState, type AppStateStatus} from 'react-native';
import {act, create, type ReactTestRenderer} from 'react-test-renderer';

import {useAppState} from '#src/Hooks/Util/useAppState';

const listeners = new Set<(state: AppStateStatus) => void>();

/** What React Native does when the app changes state: update `currentState`, then tell whoever is subscribed. */
const changeAppState = (state: AppStateStatus) => {
  AppState.currentState = state;
  listeners.forEach(listener => listener(state));
};

let seen: AppStateStatus | undefined;
const Probe = () => {
  seen = useAppState();
  return null;
};

/** Changes the state after the first render but before effects subscribe, as an iOS cold start does. */
const ActivateBeforeEffects = () => {
  useLayoutEffect(() => changeAppState('active'), []);
  return null;
};

describe('useAppState', () => {
  const originalState = AppState.currentState;
  let renderer: ReactTestRenderer | undefined;

  const render = async (element: React.JSX.Element) => {
    await act(async () => {
      renderer = create(element);
    });
  };

  beforeEach(() => {
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
      const onChange = listener as (state: AppStateStatus) => void;
      listeners.add(onChange);
      return {remove: () => listeners.delete(onChange)} as unknown as ReturnType<typeof AppState.addEventListener>;
    });
  });

  afterEach(async () => {
    await act(async () => renderer?.unmount());
    jest.restoreAllMocks();
    listeners.clear();
    AppState.currentState = originalState;
  });

  test('sees a change that lands before it subscribes', async () => {
    AppState.currentState = 'inactive';
    await render(
      <>
        <Probe />
        <ActivateBeforeEffects />
      </>,
    );
    expect(seen).toBe('active');
  });

  test('follows later changes and unsubscribes on unmount', async () => {
    AppState.currentState = 'active';
    await render(<Probe />);
    await act(async () => changeAppState('background'));
    expect(seen).toBe('background');
    await act(async () => changeAppState('active'));
    expect(seen).toBe('active');
    await act(async () => renderer?.unmount());
    expect(listeners.size).toBe(0);
  });
});
