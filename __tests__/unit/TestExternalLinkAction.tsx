import {
  createNavigatorFactory,
  NavigationContainer,
  type NavigationProp,
  type ParamListBase,
  StackRouter,
  TabRouter,
  useNavigationBuilder,
} from '@react-navigation/native';
import React, {type PropsWithChildren} from 'react';
import {act, create, type ReactTestRenderer} from 'react-test-renderer';

import {navigationLinking} from '#src/Libraries/Linking';
import {navigationRef} from '#src/Libraries/NavigationRef';
import {getExternalLinkAction} from '#src/Libraries/OpenPath';

jest.mock('#src/Libraries/Logger', () => ({
  createLogger: () => ({debug: jest.fn(), info: jest.fn(), warn: jest.fn(), error: jest.fn()}),
}));

/*
 * A link is delivered to a real container, and each case asserts where the user ends up. Checking only the action the
 * app returns misses who React Navigation sends it to.
 */

/** A navigator with the given router that renders nothing but its focused screen. */
const createNavigator = (router: typeof StackRouter | typeof TabRouter) => {
  const Navigator = ({children}: PropsWithChildren) => {
    const {state, descriptors, NavigationContent} = useNavigationBuilder(router as typeof StackRouter, {children});
    return <NavigationContent>{descriptors[state.routes[state.index].key].render()}</NavigationContent>;
  };
  // `any` params: the screens here are only names.
  return createNavigatorFactory(Navigator)() as unknown as {
    Navigator: React.ComponentType<PropsWithChildren>;
    Screen: React.ComponentType<{name: string; component: React.ComponentType}>;
  };
};

const RootStack = createNavigator(StackRouter);
const Tabs = createNavigator(TabRouter);
const TabStack = createNavigator(StackRouter);

const Empty = () => null;

const TodayStack = () => (
  <TabStack.Navigator>
    <TabStack.Screen name={'TodayScreen'} component={Empty} />
    <TabStack.Screen name={'SettingsScreen'} component={Empty} />
    <TabStack.Screen name={'KrakenTalkReceiveScreen'} component={Empty} />
  </TabStack.Navigator>
);

// Its stack has no incoming call screen, like the setup flow.
const BareStack = () => (
  <TabStack.Navigator>
    <TabStack.Screen name={'OobeWelcomeScreen'} component={Empty} />
  </TabStack.Navigator>
);

const SeamailStack = () => (
  <TabStack.Navigator>
    <TabStack.Screen name={'SeamailListScreen'} component={Empty} />
    <TabStack.Screen name={'KrakenTalkReceiveScreen'} component={Empty} />
    <TabStack.Screen name={'KrakenTalkHelpScreen'} component={Empty} />
  </TabStack.Navigator>
);

const CALL_PATH = 'phonecall/B13F1F2C-6CAC-4A33-A0AC-A19873EF5A12/from/B13F1F2C-6CAC-4A33-A0AC-A19873EF5A12/sam';

let deliver: (url: string) => void;
let renderer: ReactTestRenderer;

/** Start the app on the first tab, whose stack is `FirstTab`. */
const startApp = (FirstTab: React.ComponentType) => {
  const Content = () => (
    <Tabs.Navigator>
      <Tabs.Screen name={'TodayTab'} component={FirstTab} />
      <Tabs.Screen name={'SeamailTab'} component={SeamailStack} />
    </Tabs.Navigator>
  );
  act(() => {
    renderer = create(
      <NavigationContainer
        ref={navigationRef}
        linking={{
          prefixes: ['tricordarr://'],
          config: navigationLinking.config,
          getInitialURL: () => null,
          subscribe: listener => {
            deliver = listener;
            return () => {};
          },
          getActionFromState: getExternalLinkAction,
        }}>
        <RootStack.Navigator>
          <RootStack.Screen name={'RootContentScreen'} component={Content} />
        </RootStack.Navigator>
      </NavigationContainer>,
    );
  });
};

const openLink = (path: string) => act(() => deliver(`tricordarr://${path}`));
const goBack = () => act(() => navigationRef.goBack());

/** The focused tab and screen. */
const location = () => {
  const navigation = navigationRef as unknown as NavigationProp<ParamListBase>;
  const root = navigation.getState();
  const content = root.routes[root.index].state!;
  const tab = content.routes[content.index!];
  return `${tab.name}/${navigationRef.getCurrentRoute()?.name}`;
};

describe('a link that arrives while the app is running', () => {
  afterEach(() => act(() => renderer.unmount()));

  it('opens an incoming call over the current screen, and Back returns to it', () => {
    startApp(TodayStack);
    act(() => (navigationRef.navigate as (name: string) => void)('SettingsScreen'));

    openLink(CALL_PATH);
    expect(location()).toBe('TodayTab/KrakenTalkReceiveScreen');

    goBack();
    expect(location()).toBe('TodayTab/SettingsScreen');
  });

  it('opens an incoming call in its own tab when the current stack cannot take it', () => {
    startApp(BareStack);

    openLink(CALL_PATH);

    expect(location()).toBe('SeamailTab/KrakenTalkReceiveScreen');
  });

  it('opens any other link in its own tab', () => {
    startApp(TodayStack);

    openLink('phonecall/help');

    expect(location()).toBe('SeamailTab/KrakenTalkHelpScreen');
  });
});
