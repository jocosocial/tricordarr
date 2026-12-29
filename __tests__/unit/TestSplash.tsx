import {NavigationContainer} from '@react-navigation/native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import React from 'react';
import {act, create, type ReactTestRenderer} from 'react-test-renderer';

import {RootErrorFallback} from '#src/Components/Views/Static/RootErrorFallback';
import {hideSplash} from '#src/Libraries/Splash';

const mockHideSplash = jest.fn();

jest.mock('#specs/NativeTricordarrModule', () => ({
  __esModule: true,
  default: {hideSplash: () => mockHideSplash()},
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

  it('never throws, so it cannot break an error screen', () => {
    mockHideSplash.mockImplementation(() => {
      throw new Error('native');
    });
    expect(hideSplash).not.toThrow();
  });
});
