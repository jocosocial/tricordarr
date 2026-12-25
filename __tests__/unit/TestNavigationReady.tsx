import {createNavigatorFactory, NavigationContainer, StackRouter, useNavigationBuilder} from '@react-navigation/native';
import React, {Fragment, type PropsWithChildren, useEffect, useState} from 'react';
import {act, create, type ReactTestRenderer} from 'react-test-renderer';

import {
  consumeStashedNavigationState,
  markNavigationReady,
  navigationRef,
  stashNavigationState,
  whenNavigationReady,
} from '#src/Libraries/NavigationRef';

/*
 * A session switch remounts the root navigator inside a container that stays. These use a real container, because what
 * matters is whether it takes a navigation at the moment the wait ends.
 */

const Navigator = ({children}: PropsWithChildren) => {
  const {state, descriptors, NavigationContent} = useNavigationBuilder(StackRouter, {children});
  return <NavigationContent>{descriptors[state.routes[state.index].key].render()}</NavigationContent>;
};
const Stack = createNavigatorFactory(Navigator)() as unknown as {
  Navigator: React.ComponentType<PropsWithChildren>;
  Screen: React.ComponentType<{name: string; component: React.ComponentType}>;
};
const Empty = () => null;
const navigate = navigationRef.navigate as unknown as (name: string) => void;

/** Restores and reports readiness the way RootStackNavigator does. */
const Root = () => {
  const [stashed] = useState(() => consumeStashedNavigationState());
  useEffect(() => {
    if (stashed) {
      navigationRef.resetRoot(stashed);
    }
    return markNavigationReady();
  }, [stashed]);
  return (
    <Stack.Navigator>
      <Stack.Screen name={'Today'} component={Empty} />
      <Stack.Screen name={'Settings'} component={Empty} />
      <Stack.Screen name={'Linked'} component={Empty} />
    </Stack.Navigator>
  );
};

/** Waits from an earlier sibling of the navigator, as AccountLinkHandler does. */
const Waiter = ({onReady}: {onReady: () => void}) => {
  useEffect(() => whenNavigationReady(onReady), [onReady]);
  return null;
};

const app = (session: string, onReady?: () => void) => (
  <NavigationContainer ref={navigationRef}>
    <Fragment key={session}>
      {onReady && <Waiter onReady={onReady} />}
      <Root />
    </Fragment>
  </NavigationContainer>
);

describe('whenNavigationReady', () => {
  let renderer: ReactTestRenderer;
  const render = (element: React.ReactElement) =>
    act(() => {
      if (renderer) {
        renderer.update(element);
      } else {
        renderer = create(element);
      }
    });

  afterEach(() => {
    act(() => renderer.unmount());
    renderer = undefined as unknown as ReactTestRenderer;
  });

  it('navigates on the first mount and again after a session switch', () => {
    const openLink = jest.fn(() => navigate('Linked'));
    render(app('a', openLink));
    expect(openLink).toHaveBeenCalledTimes(1);
    expect(navigationRef.getCurrentRoute()?.name).toBe('Linked');

    const openNext = jest.fn(() => navigate('Settings'));
    render(app('b', openNext));
    expect(openNext).toHaveBeenCalledTimes(1);
    expect(navigationRef.getCurrentRoute()?.name).toBe('Settings');
  });

  it('puts a stashed state back before anything waiting navigates', () => {
    render(app('a'));
    act(() => navigate('Settings'));
    stashNavigationState();
    render(app('b', () => navigate('Linked')));
    expect(navigationRef.getRootState().routes.map(route => route.name)).toEqual(['Today', 'Settings', 'Linked']);
  });

  it('runs at once when already mounted, and never after the wait is cancelled', () => {
    render(app('a'));
    const now = jest.fn();
    whenNavigationReady(now);
    expect(now).toHaveBeenCalledTimes(1);

    act(() => renderer.update(<Fragment />));
    const cancelled = jest.fn();
    whenNavigationReady(cancelled)();
    render(app('b'));
    expect(cancelled).not.toHaveBeenCalled();
  });
});
