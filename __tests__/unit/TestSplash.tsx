import {NavigationContainer} from '@react-navigation/native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import React from 'react';
import {act, create, type ReactTestRenderer} from 'react-test-renderer';

import {RootErrorFallback} from '#src/Components/Views/Static/RootErrorFallback';
import {hideSplash, holdSplash} from '#src/Libraries/Splash';

const mockHideSplash = jest.fn();

const mockPreventAutoHide = jest.fn(() => Promise.resolve(true));

jest.mock('expo-splash-screen', () => ({
  hide: () => mockHideSplash(),
  preventAutoHideAsync: () => mockPreventAutoHide(),
}));
jest.mock('#src/Libraries/Logger', () => ({
  createLogger: () => ({debug: jest.fn(), info: jest.fn(), warn: jest.fn(), error: jest.fn()}),
}));

const Stack = createNativeStackNavigator();
const Screen = () => null;

/** The container as NavigationProvider sets it up, holding what LoadingProvider shows. */
const App = ({isLoading}: {isLoading: boolean}) => (
  <NavigationContainer onReady={hideSplash}>
    {isLoading ? null : (
      <Stack.Navigator>
        <Stack.Screen name={'Home'} component={Screen} />
      </Stack.Navigator>
    )}
  </NavigationContainer>
);

describe('hideSplash', () => {
  let renderer: ReactTestRenderer;

  beforeEach(() => mockHideSplash.mockReset());
  afterEach(() => act(() => renderer?.unmount()));

  it('waits for the first navigator, not just the container, so loading stays behind the splash', async () => {
    await act(async () => {
      renderer = create(<App isLoading={true} />);
    });
    expect(mockHideSplash).not.toHaveBeenCalled();
    await act(async () => renderer.update(<App isLoading={false} />));
    expect(mockHideSplash).toHaveBeenCalledTimes(1);
  });

  it('reveals the error screen when startup fails', async () => {
    await act(async () => {
      renderer = create(<RootErrorFallback error={new Error('boom')} resetError={() => {}} />);
    });
    expect(mockHideSplash).toHaveBeenCalledTimes(1);
  });

  it('reveals whatever the app has drawn when a held startup passes the time limit', () => {
    jest.useFakeTimers();
    holdSplash();
    expect(mockPreventAutoHide).toHaveBeenCalledTimes(1);
    jest.advanceTimersByTime(9_999);
    expect(mockHideSplash).not.toHaveBeenCalled();
    jest.advanceTimersByTime(1);
    expect(mockHideSplash).toHaveBeenCalledTimes(1);
    jest.useRealTimers();
  });

  it('stops the time limit once the splash is hidden', () => {
    jest.useFakeTimers();
    holdSplash();
    hideSplash();
    jest.advanceTimersByTime(60_000);
    expect(mockHideSplash).toHaveBeenCalledTimes(1);
    jest.useRealTimers();
  });

  it('tries again at the time limit when hiding fails', () => {
    jest.useFakeTimers();
    holdSplash();
    mockHideSplash.mockImplementationOnce(() => {
      throw new Error('native');
    });
    hideSplash();
    expect(mockHideSplash).toHaveBeenCalledTimes(1);
    jest.advanceTimersByTime(10_000);
    expect(mockHideSplash).toHaveBeenCalledTimes(2);
    jest.useRealTimers();
  });

  it('never throws, so it cannot break an error screen', () => {
    mockHideSplash.mockImplementation(() => {
      throw new Error('native');
    });
    expect(hideSplash).not.toThrow();
  });
});
